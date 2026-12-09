import { initialBooks } from './books.js';

const storageKey = 'lumen-demo-v1';
const dayMs = 86400000;
const categories = ['Классика', 'Роман', 'Психология', 'Фантастика'];
const users = [
  {
    id: 1,
    name: 'Алексей Смирнов',
    email: 'student@lumen.ru',
    password: 'lumen',
    group: 'ИТ-21',
    role: 'STUDENT',
  },
  {
    id: 2,
    name: 'Мария Орлова',
    email: 'admin@lumen.ru',
    password: 'lumen',
    role: 'ADMIN',
  },
  {
    id: 3,
    name: 'Анна Ким',
    email: 'anna@lumen.ru',
    password: 'lumen',
    group: 'ИТ-21',
    role: 'STUDENT',
  },
  {
    id: 4,
    name: 'Дмитрий Морозов',
    email: 'dmitry@lumen.ru',
    password: 'lumen',
    group: 'ДИЗ-22',
    role: 'STUDENT',
    blocked: true,
  },
];
export function dateAt(days = 0) {
  const date = new Date();
  return new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() + days),
  )
    .toISOString()
    .slice(0, 10);
}

export function daysLeft(date) {
  return (Date.parse(date) - Date.parse(dateAt())) / dayMs;
}

export function readStorage(key, fallback, storage = globalThis.localStorage) {
  try {
    return JSON.parse(storage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function createDemo(storage = globalThis.localStorage) {
  const seed = {
    books: initialBooks.map(({ available, ...book }) => ({
      ...book,
      demoPdf: true,
    })),
    categories: [...categories],
    users: users.map((user) => ({ ...user })),
    loans: [
      {
        id: 1,
        userId: 1,
        bookId: 1,
        issued: dateAt(-8),
        due: dateAt(6),
        fine: 0,
      },
      {
        id: 2,
        userId: 1,
        bookId: 4,
        issued: dateAt(-17),
        due: dateAt(-3),
        fine: 120,
      },
      {
        id: 3,
        userId: 3,
        bookId: 6,
        issued: dateAt(-4),
        due: dateAt(2),
        fine: 0,
      },
      {
        id: 4,
        userId: 1,
        bookId: 3,
        issued: dateAt(-35),
        due: dateAt(-21),
        returned: dateAt(-22),
        fine: 0,
      },
    ],
    nextBookId: Math.max(...initialBooks.map((book) => book.id)) + 1,
    nextLoanId: 5,
  };
  const saved = readStorage(storageKey, null, storage);
  const data =
    saved &&
    ['books', 'categories', 'users', 'loans'].every((key) =>
      Array.isArray(saved[key]),
    )
      ? saved
      : seed;
  const save = () => storage.setItem(storageKey, JSON.stringify(data));
  const saveBookChanges = (changes) => {
    storage.setItem(storageKey, JSON.stringify({ ...data, ...changes }));
    Object.assign(data, changes);
  };
  const active = () => data.loans.filter((loan) => !loan.returned);
  const getUser = (id) => data.users.find((user) => user.id === id);
  const userView = ({ password, ...user }) => user;
  const available = (book) =>
    book.copies - active().filter((loan) => loan.bookId === book.id).length;
  const listBooks = () =>
    data.books.map((book) => ({ ...book, available: available(book) }));
  const findBook = (id) => data.books.find((book) => book.id === id);
  const login = (email, password) => {
    const user = data.users.find(
      (user) =>
        user.email === email.trim().toLowerCase() && user.password === password,
    );
    if (!user) throw Error('Неверный логин или пароль');
    if (user.blocked)
      throw Error('Ваш аккаунт заблокирован, обратитесь в библиотеку');
    return userView(user);
  };
  const upsertBook = (id, fields) => {
    const book = findBook(id);
    if (
      ![fields.title, fields.author, fields.description].every(Boolean) ||
      !data.categories.includes(fields.category) ||
      !Number.isInteger(fields.copies) ||
      fields.copies < 1
    )
      throw Error('Проверьте данные книги');
    const borrowed = active().filter((loan) => loan.bookId === id).length;
    if (fields.copies < borrowed)
      throw Error('Нельзя указать меньше копий, чем сейчас выдано');
    if (id != null && !book) throw Error('Книга не найдена');
    if (book) {
      saveBookChanges({
        books: data.books.map((item) =>
          item.id === id ? { ...item, ...fields } : item,
        ),
      });
    } else {
      saveBookChanges({
        books: [
          ...data.books,
          { ...fields, id: data.nextBookId, added: dateAt() },
        ],
        nextBookId: data.nextBookId + 1,
      });
    }
  };
  const deleteBook = (id) => {
    const book = findBook(id);
    if (!book) throw Error('Книга не найдена');
    if (active().some((loan) => loan.bookId === id))
      throw Error('Сначала примите возврат выданных копий');
    saveBookChanges({
      books: data.books.filter((item) => item.id !== id),
      loans: data.loans.map((loan) =>
        loan.bookId === id ? { ...loan, title: book.title } : loan,
      ),
    });
  };
  const saveCategory = (oldName, name) => {
    if (
      !name ||
      data.categories.some(
        (category) =>
          category !== oldName && category.toLowerCase() === name.toLowerCase(),
      )
    )
      throw Error('Введите новое уникальное название');
    if (oldName) {
      data.categories = data.categories.map((category) =>
        category === oldName ? name : category,
      );
      for (const book of data.books.filter((book) => book.category === oldName))
        book.category = name;
    } else data.categories.push(name);
    save();
  };
  const deleteCategory = (name) => {
    if (data.books.some((book) => book.category === name))
      throw Error('Перенесите книги в другую категорию перед удалением');
    data.categories = data.categories.filter((category) => category !== name);
    save();
  };
  const addStudent = ({ name, email, group, password }) => {
    const normalizedEmail = email.toLowerCase();
    if (!name || !group || !normalizedEmail || password.length < 4)
      throw Error('Проверьте данные студента');
    if (data.users.some((user) => user.email === normalizedEmail))
      throw Error('Этот email уже используется');
    const id = Math.max(...data.users.map((user) => user.id)) + 1;
    data.users.push({
      id,
      name,
      email: normalizedEmail,
      group,
      password,
      role: 'STUDENT',
    });
    save();
  };
  const toggleStudent = (id) => {
    const user = getUser(id);
    if (user?.role !== 'STUDENT') throw Error('Студент не найден');
    user.blocked = !user.blocked;
    save();
  };
  const changePassword = (id, current, password) => {
    const user = getUser(id);
    if (!user || user.password !== current)
      throw Error('Текущий пароль неверен');
    if (password.length < 4)
      throw Error('Пароль должен содержать минимум 4 символа');
    user.password = password;
    save();
  };
  const issue = (userId, bookId, days) => {
    const student = getUser(userId);
    const book = findBook(bookId);
    if (student?.role !== 'STUDENT' || student.blocked)
      throw Error('Выберите активного студента');
    if (!book || available(book) < 1) throw Error('Нет свободных копий');
    if (!Number.isInteger(days) || days < 1 || days > 365)
      throw Error('Укажите срок от 1 до 365 дней');
    if (
      active().some((loan) => loan.userId === userId && loan.bookId === bookId)
    )
      throw Error('Эта книга уже выдана студенту');
    data.loans.push({
      id: data.nextLoanId++,
      userId,
      bookId,
      issued: dateAt(),
      due: dateAt(days),
      fine: 0,
    });
    save();
  };
  const returnLoan = (id) => {
    const loan = active().find((loan) => loan.id === id);
    if (!loan) throw Error('Активная выдача не найдена');
    loan.returned = dateAt();
    loan.fine = loan.fine || Math.max(0, -daysLeft(loan.due)) * 40;
    save();
  };
  const payFine = (id) => {
    const loan = data.loans.find(
      (loan) => loan.id === id && loan.fine && !loan.paid,
    );
    if (!loan) throw Error('Неоплаченный штраф не найден');
    loan.paid = true;
    save();
  };
  return {
    listBooks,
    login,
    upsertBook,
    deleteBook,
    saveCategory,
    deleteCategory,
    addStudent,
    toggleStudent,
    changePassword,
    issue,
    returnLoan,
    payFine,
    listCategories: () => [...data.categories],
    listStudents: () =>
      data.users.filter((user) => user.role === 'STUDENT').map(userView),
    listLoans: () =>
      data.loans.map((loan) => ({
        ...loan,
        title: findBook(loan.bookId)?.title ?? loan.title ?? 'Удалённая книга',
        student: getUser(loan.userId)?.name ?? 'Студент',
      })),
  };
}
