import assert from 'node:assert/strict';
import { newestFirst } from '../src/api/books.js';
import test from 'node:test';
import {
  createDemo,
  dateAt,
  daysLeft,
  readStorage,
} from '../src/api/library.js';

function memoryStore() {
  const storage = new Map();
  return {
    getItem: (key) => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
  };
}

test('demo login checks credentials, distinguishes blocked students, and supports password changes', () => {
  const api = createDemo(memoryStore());
  assert.equal(api.login(' STUDENT@lumen.ru ', 'lumen').role, 'STUDENT');
  assert.equal(api.login('admin@lumen.ru', 'lumen').role, 'ADMIN');
  assert.throws(() => api.login('student@lumen.ru', 'wrong'), /Неверный/);
  assert.throws(() => api.login('dmitry@lumen.ru', 'lumen'), /заблокирован/);
  api.changePassword(1, 'lumen', 'changed');
  assert.equal(api.login('student@lumen.ru', 'changed').id, 1);
  assert.throws(() => api.login('student@lumen.ru', 'lumen'), /Неверный/);
});

test('issue and return keep copy counts correct after reload', () => {
  const store = memoryStore();
  const api = createDemo(store);
  const before = api.listBooks().find((book) => book.id === 1).available;
  api.issue(3, 1, 5);
  assert.throws(() => api.issue(3, 1, 5), /уже выдана/);
  assert.throws(() => api.issue(4, 1, 5), /активного студента/);
  assert.throws(() => api.issue(3, 2, 0), /срок/);
  assert.throws(() => api.deleteBook(1), /возврат/);
  const fresh = createDemo(store);
  const loan = fresh
    .listLoans()
    .find((loan) => loan.userId === 3 && loan.bookId === 1);
  assert.equal(loan.due, dateAt(5));
  assert.equal(
    fresh.listBooks().find((book) => book.id === 1).available,
    before - 1,
  );
  fresh.returnLoan(loan.id);
  assert.equal(
    fresh.listBooks().find((book) => book.id === 1).available,
    before,
  );
  assert.throws(() => fresh.returnLoan(loan.id), /не найдена/);
});

test('categories, new books, students and book history persist', () => {
  const store = memoryStore();
  const api = createDemo(store);
  api.saveCategory(null, 'Языки');
  api.upsertBook(null, {
    title: 'Учебник',
    author: 'Автор',
    category: 'Языки',
    description: 'Описание',
    year: 2020,
    copies: 1,
  });
  const book = api.listBooks().at(-1);
  assert.throws(() => api.deleteCategory('Языки'), /Перенесите/);
  api.saveCategory('Языки', 'Справочники');
  assert.equal(api.listBooks().at(-1).category, 'Справочники');
  api.addStudent({
    name: 'Тест Читатель',
    email: 'test@example.org',
    group: 'A',
    password: 'test123',
  });
  const student = api.login('test@example.org', 'test123');
  api.issue(student.id, book.id, 2);
  api.returnLoan(api.listLoans().at(-1).id);
  api.deleteBook(book.id);
  api.deleteCategory('Справочники');
  const fresh = createDemo(store);
  assert.equal(fresh.listLoans().at(-1).title, 'Учебник');
  assert.ok(!fresh.listBooks().some((item) => item.id === book.id));
  fresh.toggleStudent(student.id);
  assert.throws(
    () => fresh.login('test@example.org', 'test123'),
    /заблокирован/,
  );
});

test('fines cannot be paid twice and due dates handle today and overdue', () => {
  const api = createDemo(memoryStore());
  api.payFine(2);
  assert.equal(api.listLoans().find((loan) => loan.id === 2).paid, true);
  assert.throws(() => api.payFine(2), /не найден/);
  assert.equal(daysLeft(dateAt()), 0);
  assert.equal(daysLeft(dateAt(-1)), -1);
});

test('malformed storage falls back to seed data', () => {
  const storage = { getItem: () => '{' };
  assert.equal(readStorage('session', null, storage), null);
  assert.equal(createDemo(storage).listBooks().length, 6);
});

test('newest books added on the same day appear first', () => {
  const api = createDemo(memoryStore());
  const fields = {
    author: 'Автор',
    category: 'Классика',
    description: 'Описание',
    year: 2020,
    copies: 1,
  };
  api.upsertBook(null, { ...fields, title: 'Первая книга' });
  api.upsertBook(null, { ...fields, title: 'Вторая книга' });
  assert.deepEqual(
    api
      .listBooks()
      .sort(newestFirst)
      .slice(0, 2)
      .map((book) => book.title),
    ['Вторая книга', 'Первая книга'],
  );
});

test('failed storage writes do not change the in-memory book or history', () => {
  const storage = memoryStore();
  storage.setItem = () => {
    throw Error('Хранилище заполнено');
  };
  const api = createDemo(storage);
  const book = api.listBooks().find((book) => book.id === 3);
  assert.throws(
    () => api.upsertBook(book.id, { ...book, title: 'Новое название' }),
    /заполнено/,
  );
  assert.throws(() => api.deleteBook(book.id), /заполнено/);
  assert.equal(
    api.listBooks().find((item) => item.id === book.id).title,
    book.title,
  );
  assert.equal(
    api.listLoans().find((loan) => loan.bookId === book.id).title,
    book.title,
  );
});
