import { newestFirst } from './api/books.js';
const empty = (text) => `<p class="empty-state">${text}</p>`;
const button = (action, label, id = '') =>
  `<button type="button" class="btn subtle small" data-action="${action}" data-id="${id}">${label}</button>`;
const heading = (title, action = '') =>
  `<div class="table-head"><h2>${title}</h2>${action}</div>`;
const field = (label, name, attributes = '') =>
  `<label>${label}<input name="${name}" ${attributes}></label>`;
const number = (label, name, value, min, max) =>
  field(
    label,
    name,
    `type="number" value="${value}" min="${min}" max="${max}" required`,
  );
const matches = (text, query) =>
  text.toLowerCase().includes(query.toLowerCase().trim());

export function adminPage(tab, api, esc, query, category, sort, page) {
  const tabs = [
    ['books', 'Книги'],
    ['categories', 'Категории'],
    ['students', 'Студенты'],
    ['loans', 'Выдача и возврат'],
  ];
  const books = api.listBooks();
  const students = api.listStudents();
  const loans = api.listLoans();
  const active = loans.filter((loan) => !loan.returned);
  const unpaid = loans.filter((loan) => loan.fine > 0 && !loan.paid);
  const stats = [
    ['Всего книг', books.length],
    ['На руках', active.length],
    ['Должников', new Set(unpaid.map((loan) => loan.userId)).size],
    ['Штрафы', `${unpaid.reduce((sum, loan) => sum + loan.fine, 0)} ₽`],
  ];
  const search = (label) =>
    `<div class="catalog-toolbar"><input id="admin-search" aria-label="${label}" placeholder="${label}" value="${esc(query)}">${
      tab === 'books'
        ? `<select id="admin-category" aria-label="Категория"><option value="">Все категории</option>${api
            .listCategories()
            .map(
              (name) =>
                `<option ${name === category ? 'selected' : ''}>${esc(name)}</option>`,
            )
            .join(
              '',
            )}</select><select id="admin-sort" aria-label="Сортировка"><option value="title">По названию</option><option value="new" ${sort === 'new' ? 'selected' : ''}>Сначала новые</option></select>`
        : ''
    }</div>`;
  let content;
  if (tab === 'books') {
    const results = books
      .filter(
        (book) =>
          (!category || book.category === category) &&
          matches(`${book.title} ${book.author}`, query),
      )
      .sort((a, b) =>
        sort === 'new'
          ? newestFirst(a, b)
          : a.title.localeCompare(b.title, 'ru'),
      );
    const total = Math.max(1, Math.ceil(results.length / 8));
    const current = Math.min(total, page);
    content =
      heading('Все книги', button('book', '+ Добавить книгу')) +
      search('Поиск по названию или автору') +
      `<div id="admin-results">${
        results.length
          ? `<div class="table-wrap"><table><thead><tr><th>Книга</th><th>Категория</th><th>Доступно</th><th>Действия</th></tr></thead><tbody>${results
              .slice((current - 1) * 8, current * 8)
              .map(
                (book) =>
                  `<tr><td><a href="#/books/${book.id}">${esc(book.title)}</a><br><small>${esc(book.author)}</small></td><td>${esc(book.category)}</td><td>${book.available} / ${book.copies}</td><td>${button('book', 'Править', book.id)} ${button('qr', 'QR', book.id)} ${button('delete-book', 'Удалить', book.id)}</td></tr>`,
              )
              .join('')}</tbody></table></div>`
          : empty('Ничего не найдено')
      }${total > 1 ? `<div class="pagination"><button class="btn subtle" data-admin-page="${current - 1}" ${current === 1 ? 'disabled' : ''}>Назад</button><span>${current} / ${total}</span><button class="btn subtle" data-admin-page="${current + 1}" ${current === total ? 'disabled' : ''}>Далее</button></div>` : ''}</div>`;
  } else if (tab === 'categories') {
    content =
      heading('Категории', button('category', '+ Добавить категорию')) +
      `<div class="category-list">${
        api
          .listCategories()
          .map(
            (name, index) =>
              `<div><strong>${esc(name)}</strong><span>${books.filter((book) => book.category === name).length} книг</span>${button('category', 'Править', index)} ${button('delete-category', 'Удалить', index)}</div>`,
          )
          .join('') || empty('Категорий пока нет')
      }</div>`;
  } else if (tab === 'students') {
    content =
      heading('Студенты', button('student', '+ Добавить студента')) +
      search('Поиск по имени, email или группе') +
      `<div id="admin-results" class="student-list">${
        students
          .filter((user) =>
            matches(`${user.name} ${user.email} ${user.group}`, query),
          )
          .map(
            (user) =>
              `<div class="student-row"><div><strong>${esc(user.name)}</strong><small>${esc(user.email)} · ${esc(user.group)}</small></div><span class="tag ${user.blocked ? 'red' : 'green'}">${user.blocked ? 'Заблокирован' : 'Активен'}</span>${button('student-detail', 'История', user.id)} ${button('block', user.blocked ? 'Разблокировать' : 'Заблокировать', user.id)}</div>`,
          )
          .join('') || empty('Студенты не найдены')
      }</div>`;
  } else {
    content =
      heading('Выдача и возврат', button('issue', '+ Оформить выдачу')) +
      `<div class="loan-admin-list">${active.map((loan) => `<div class="admin-loan"><div><strong>${esc(loan.title)}</strong><small>${esc(loan.student)} · до ${esc(loan.due)}</small></div>${button('return', 'Принять возврат', loan.id)}</div>`).join('') || empty('Активных выдач нет')}</div><h3>Неоплаченные штрафы</h3><div class="loan-admin-list">${unpaid.map((loan) => `<div class="admin-loan"><div><strong>${esc(loan.student)}</strong><small>${esc(loan.title)}</small></div><span>${loan.fine} ₽</span>${button('pay', 'Штраф оплачен', loan.id)}</div>`).join('') || empty('Должников нет')}</div>`;
  }
  return `<section class="admin-welcome"><div><p class="eyebrow">ПАНЕЛЬ УПРАВЛЕНИЯ</p><h1>Добро пожаловать</h1><p>Управляйте библиотекой в одном месте.</p></div></section><div class="stats-grid">${stats.map(([label, value]) => `<div class="stat-card"><p>${label}</p><strong>${value}</strong></div>`).join('')}</div><section class="admin-panel panel"><nav class="tabs" aria-label="Управление">${tabs.map(([id, label]) => `<a class="tab ${tab === id ? 'active' : ''}" href="#/admin/${id}" ${tab === id ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>${content}</section>`;
}

export function adminDialog(action, id, api, esc, formatDate) {
  const books = api.listBooks();
  const book = books.find((item) => item.id === id);
  const students = api.listStudents();
  const student = students.find((item) => item.id === id);
  const categories = api.listCategories();
  const category = categories[id];
  const loan = api.listLoans().find((item) => item.id === id);
  const confirm = (title, value) => [
    title,
    `<p>${esc(value)}</p>`,
    'Подтвердить',
  ];
  const text = (label, key, value = '') =>
    field(label, key, `value="${esc(value)}" required maxlength="150"`);
  const file = (label, key, accept, required) =>
    field(
      label,
      key,
      `type="file" accept="${accept}" ${required ? 'required' : ''}`,
    );
  if (action === 'book')
    return [
      book ? 'Редактировать книгу' : 'Добавить книгу',
      `${text('Название', 'title', book?.title)}${text('Автор', 'author', book?.author)}<label>Категория<select name="category" required><option value="">Выберите категорию</option>${categories.map((name) => `<option ${book?.category === name ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select></label><label>Описание<textarea name="description" required maxlength="3000">${esc(book?.description)}</textarea></label>${number('Год', 'year', book?.year ?? new Date().getFullYear(), 1, new Date().getFullYear())}${number('Количество копий', 'copies', book?.copies ?? 1, 1, 10000)}${file('Обложка', 'cover', 'image/png,image/jpeg,image/webp', false)}${file('Книга в PDF', 'pdf', 'application/pdf', !book)}`,
      'Сохранить',
    ];
  if (action === 'delete-book') return confirm('Удалить книгу?', book?.title);
  if (action === 'category')
    return [
      category ? 'Редактировать категорию' : 'Добавить категорию',
      text('Название', 'name', category),
      'Сохранить',
    ];
  if (action === 'delete-category')
    return confirm('Удалить категорию?', category);
  if (action === 'student')
    return [
      'Добавить студента',
      `${text('ФИО', 'name')}${field('Email', 'email', 'type="email" required maxlength="254"')}${text('Группа', 'group')}${field('Временный пароль', 'password', 'type="password" required minlength="4" maxlength="128"')}`,
      'Добавить',
    ];
  if (action === 'block')
    return confirm(
      student?.blocked ? 'Разблокировать студента?' : 'Заблокировать студента?',
      student?.name,
    );
  if (action === 'student-detail')
    return [
      student?.name,
      `<ul>${
        api
          .listLoans()
          .filter((item) => item.userId === id)
          .map(
            (item) =>
              `<li>${esc(item.title)} · выдана ${formatDate(item.issued)} · ${item.returned ? `возвращена ${formatDate(item.returned)}` : `до ${formatDate(item.due)}`}</li>`,
          )
          .join('') || '<li>Выдач пока нет</li>'
      }</ul>`,
    ];
  if (action === 'issue') {
    const eligible = students.filter((user) => !user.blocked);
    const available = books.filter((item) => item.available > 0);
    if (!eligible.length || !available.length)
      return [
        'Выдача недоступна',
        empty('Нужны активный студент и свободная книга'),
      ];
    return [
      'Оформить выдачу',
      `<label>Поиск студента<input id="loan-student-search" type="search"></label><label>Студент<select name="userId" required><option value="">Выберите студента</option>${eligible.map((user) => `<option value="${user.id}">${esc(user.name)} · ${esc(user.group)}</option>`).join('')}</select></label><label>Книга<select name="bookId" required><option value="">Выберите книгу</option>${available.map((item) => `<option value="${item.id}">${esc(item.title)} (${item.available})</option>`).join('')}</select></label>${number('Срок в днях', 'days', 14, 1, 365)}`,
      'Выдать',
    ];
  }
  if (action === 'return') return confirm('Принять возврат?', loan?.title);
  if (action === 'pay')
    return confirm(
      'Отметить штраф оплаченным?',
      `${loan?.student} · ${loan?.fine} ₽`,
    );
  return null;
}
