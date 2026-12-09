import './styles.css';
import { newestFirst } from './api/books.js';
import QRCode from 'qrcode';
import { createDemo, daysLeft, readStorage } from './api/library.js';
import { getFile, removeFiles, saveFile } from './api/files.js';
import { adminPage, adminDialog } from './admin.js';
import { home, about } from './intro.js';

const app = document.querySelector('#app');
const icons = { book: '▣', arrow: '→' };
const sessionKey = 'lumen-demo-session';
const demoMode = import.meta.env.VITE_USE_MOCKS !== 'false';
const api = demoMode ? createDemo() : null;
const savedUser = readStorage(sessionKey, null);
const state = {
  user:
    savedUser &&
    typeof savedUser.name === 'string' &&
    ['STUDENT', 'ADMIN'].includes(savedUser.role)
      ? savedUser
      : null,
  query: '',
  category: '',
  sort: 'title',
  page: 1,
  adminQuery: '',
  adminCategory: '',
  adminSort: 'title',
  adminPage: 1,
  returnTo: null,
};
let searchTimer;
let toastTimer;
let routeVersion = 0;
const objectUrls = new Set();
const moduleUrl = new URL(import.meta.url);
const appRoot = new URL('../', moduleUrl);
const route = () => {
  const fragment = location.hash.slice(1).split('?')[0];
  const path = location.pathname.startsWith(appRoot.pathname)
    ? '/' + location.pathname.slice(appRoot.pathname.length)
    : location.pathname;
  const routePath = (fragment || path).replace(/\/+$/, '');
  return !routePath || (!fragment && routePath === '/index.html')
    ? '/'
    : routePath;
};
const href = (path) => `#${path}`;
const navigate = (path) => {
  if (location.hash !== href(path)) location.hash = href(path);
  else render();
};
const esc = (value) =>
  String(value ?? '').replace(
    /[&<>'"]/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[
        c
      ],
  );
const findBook = (id) => api.listBooks().find((book) => book.id === Number(id));
const empty = (text) => `<p class="empty-state">${text}</p>`;
const qrCode = (book) => `LUMEN-${String(book.id).padStart(3, '0')}`;
const formatDate = (date) =>
  date
    ? new Intl.DateTimeFormat('ru-RU', {
        dateStyle: 'medium',
        timeZone: 'UTC',
      }).format(new Date(date))
    : '—';
const base = appRoot.pathname;
const placeHolder = `${base}cover.svg`;

function cover(book, alt = '') {
  const remote = /^https:\/\//.test(book.cover || '')
    ? book.cover
    : placeHolder;
  return `<img ${book.coverId ? `data-cover="${book.coverId}"` : ''} src="${esc(remote)}" alt="${esc(alt)}" loading="lazy">`;
}

function shell(content, title = '') {
  const cabinet = state.user?.role === 'ADMIN' ? '/admin' : '/profile';
  return `<header class="topbar"><a class="brand" href="#/" aria-label="Lumen, на главную"><span class="brand-mark">▣</span><span>Lumen</span></a><nav class="nav" aria-label="Основное меню"><a href="#/books">Каталог</a><a href="#/about">О библиотеке</a></nav><div class="header-actions"><button class="icon-btn mobile-only" id="mobile-menu" type="button" aria-label="Меню" aria-expanded="false" aria-controls="mobile-nav">☰</button>${state.user ? `<a class="login-link desktop-only" href="${href(cabinet)}">Кабинет</a><button id="logout" type="button" class="btn subtle small">Выйти</button>` : '<a class="login-link" href="#/login">Войти</a>'}</div></header><nav class="mobile-nav" id="mobile-nav" aria-label="Мобильное меню" hidden><a href="#/books">Каталог</a><a href="#/about">О библиотеке</a>${state.user ? `<a href="${href(cabinet)}">Кабинет</a>` : ''}</nav><main class="page">${title ? `<div class="page-heading"><div><p class="eyebrow">LUMEN LIBRARY</p><h1>${esc(title)}</h1></div></div>` : ''}${content}</main><footer><div class="footer-brand"><span class="brand-mark">▣</span><strong>Lumen</strong><span>Тихое место для больших историй.</span></div><div class="footer-links"><a href="#/books">Каталог</a><a href="#/about">О библиотеке</a></div></footer>`;
}

function bookCard(book) {
  const path = href(`/books/${book.id}`);
  return `<article class="book-card-ui"><a href="${path}" class="cover-wrap">${cover(book, `Обложка книги «${book.title}»`)}<span class="availability ${book.available ? '' : 'out'}">${book.available ? `${book.available} доступно` : 'Все выданы'}</span></a><div class="book-meta"><span class="category">${esc(book.category)}</span><h3><a href="${path}">${esc(book.title)}</a></h3><p>${esc(book.author)}</p><div class="book-bottom"><span>${book.year}</span></div></div></article>`;
}

function catalogResults() {
  const query = state.query.trim().toLowerCase();
  const books = api
    .listBooks()
    .filter(
      (book) =>
        (!state.category || book.category === state.category) &&
        `${book.title} ${book.author}`.toLowerCase().includes(query),
    )
    .sort((a, b) =>
      state.sort === 'new'
        ? newestFirst(a, b)
        : a.title.localeCompare(b.title, 'ru'),
    );
  const total = Math.max(1, Math.ceil(books.length / 4));
  const current = Math.min(total, state.page);
  return `<p class="catalog-summary">Найдено книг: ${books.length}</p>${
    books.length
      ? `<div class="book-grid catalog-grid">${books
          .slice((current - 1) * 4, current * 4)
          .map(bookCard)
          .join('')}</div>`
      : empty('По вашему запросу ничего не найдено')
  }${total > 1 ? `<nav class="pagination" aria-label="Страницы каталога"><button class="btn subtle" data-page="${current - 1}" ${current === 1 ? 'disabled' : ''}>Назад</button><span>${current} / ${total}</span><button class="btn subtle" data-page="${current + 1}" ${current === total ? 'disabled' : ''}>Далее</button></nav>` : ''}`;
}

function catalog() {
  return shell(
    `<div class="catalog-toolbar"><div class="search-box"><input id="search" type="search" value="${esc(state.query)}" placeholder="Поиск по названию или автору" aria-label="Поиск по названию или автору"></div><select id="category" aria-label="Категория"><option value="">Все категории</option>${api
      .listCategories()
      .map(
        (name) =>
          `<option ${name === state.category ? 'selected' : ''}>${esc(name)}</option>`,
      )
      .join(
        '',
      )}</select><select id="sort" aria-label="Сортировка"><option value="title">По названию</option><option value="new" ${state.sort === 'new' ? 'selected' : ''}>Сначала новые</option></select></div><div id="catalog-results">${catalogResults()}</div>`,
    'Каталог книг',
  );
}

function detail(book) {
  if (!book) return missing();
  const canRead = book.pdfId || book.demoPdf;
  const action =
    state.user?.role === 'STUDENT' && canRead
      ? `<a class="btn primary" href="#/books/${book.id}/read">Читать онлайн</a>`
      : !state.user
        ? `<a class="btn primary" href="#/login" data-read-login="${book.id}">Войдите, чтобы читать онлайн</a>`
        : `<p>${canRead ? 'Онлайн-чтение доступно студентам.' : 'PDF пока не добавлен.'}</p>`;
  return shell(
    `<div class="detail-layout"><div class="detail-cover">${cover(book, `Обложка книги «${book.title}»`)}<span class="qr-label">QR · ${qrCode(book)}</span></div><div class="detail-content"><span class="category">${esc(book.category)} · ${book.year}</span><h1>${esc(book.title)}</h1><p class="detail-author">${esc(book.author)}</p><p class="detail-description">${esc(book.description)}</p><div class="detail-info"><div><span>Доступно</span><strong>${book.available} из ${book.copies}</strong></div><div><span>Формат</span><strong>${canRead ? 'Печатная · PDF' : 'Печатная'}</strong></div></div><div class="detail-actions">${action}</div></div></div>`,
  );
}

function reader(book) {
  if (!book) return missing();
  return shell(
    `<div class="reader-head"><a class="back-link" href="#/books/${book.id}">← К информации о книге</a><span>${esc(book.title)}</span></div><div id="pdf-view">${book.demoPdf ? pdfFrame(`${base}demo.pdf`, true) : book.pdfId ? '<p role="status">Загружаем PDF…</p>' : empty('PDF пока не добавлен')}</div>`,
    'Онлайн-чтение',
  );
}

function pdfFrame(url, demo = false) {
  return `${demo ? '<p>Демонстрационный PDF, не полный текст книги.</p>' : ''}<p><a class="text-link" href="${esc(url)}" target="_blank" rel="noopener">Открыть PDF отдельно</a></p><iframe class="pdf-frame" src="${esc(url)}" title="Просмотр PDF"></iframe>`;
}

function login() {
  return shell(
    `<section class="auth-layout"><div class="auth-aside"><p class="eyebrow">ДОБРО ПОЖАЛОВАТЬ</p><h1>Ваше место<br>для <em>чтения</em>.</h1><p>Войдите, чтобы видеть свои книги или управлять выдачами.</p></div><form class="auth-card" id="login-form"><div class="form-title"><span class="brand-mark">▣</span><h2>Вход в Lumen</h2><p>Используйте тестовый аккаунт для входа</p></div><label>Email<input name="email" type="email" autocomplete="username" required></label><label>Пароль<input name="password" type="password" autocomplete="current-password" required></label><p class="form-error" role="alert" hidden></p><div class="demo-accounts"><button type="button" data-demo="student">Студент <span>student@lumen.ru / lumen</span></button><button type="button" data-demo="admin">Администратор <span>admin@lumen.ru / lumen</span></button></div><button class="btn primary full" type="submit">Войти →</button><p class="form-foot">Аккаунт создаёт администратор.</p></form></section>`,
  );
}

function profile() {
  const loans = api.listLoans().filter((loan) => loan.userId === state.user.id);
  const active = loans.filter((loan) => !loan.returned);
  const history = loans
    .filter((loan) => loan.returned)
    .sort((a, b) => b.returned.localeCompare(a.returned));
  const total = loans
    .filter((loan) => !loan.paid)
    .reduce((sum, loan) => sum + loan.fine, 0);
  return shell(
    `<section class="profile-top"><div class="profile-avatar">${esc(state.user.name[0])}</div><div><p class="eyebrow">ЛИЧНЫЙ КАБИНЕТ</p><h1>${esc(state.user.name)}</h1><p>${esc(state.user.email)} · ${esc(state.user.group)}</p></div><button type="button" class="btn subtle" data-action="password">Сменить пароль</button></section><div class="profile-grid"><section class="panel loans-panel"><h2>Книги на руках</h2>${
      active
        .map((loan) => {
          const left = daysLeft(loan.due);
          return `<div class="loan-row"><div><strong><a href="#/books/${loan.bookId}">${esc(loan.title)}</a></strong><small>Выдана ${formatDate(loan.issued)}</small></div><span class="tag ${left < 0 ? 'red' : left <= 3 ? 'yellow' : 'green'}">${left < 0 ? 'Просрочено' : 'Вернуть'}: ${formatDate(loan.due)}</span></div>`;
        })
        .join('') || empty('У вас пока нет книг')
    }</section><aside class="panel status-panel"><h2>Текущие штрафы</h2><strong>${total} ₽</strong></aside></div><section class="panel history-panel"><h2>История выдач</h2>${history.map((loan) => `<div class="history-row"><div><strong>${esc(loan.title)}</strong><small>Выдана ${formatDate(loan.issued)} · возвращена ${formatDate(loan.returned)}</small></div></div>`).join('') || empty('Вы ещё не возвращали книги')}</section>`,
  );
}

const missing = () =>
  shell(
    '<div class="empty-state large"><span>404</span><h2>Страница не найдена</h2><a class="btn primary" href="#/">На главную</a></div>',
  );
const forbidden = () =>
  shell(
    '<div class="empty-state large"><span>403</span><h2>Нет доступа</h2><a class="btn primary" href="#/">На главную</a></div>',
  );
const adminPattern = /^\/admin(?:\/(books|categories|students|loans))?\/?$/;

function screen(path) {
  if (!api)
    return shell(
      empty(
        'Режим API пока не подключён. Для локального запуска укажите VITE_USE_MOCKS=true.',
      ),
      'API недоступен',
    );
  if (path === '/') return home(shell, api, bookCard, icons);
  if (path === '/about') return about(shell);
  if (path === '/books') return catalog();
  if (path === '/login') return login();
  if (path === '/profile')
    return state.user?.role === 'STUDENT' ? profile() : forbidden();
  const admin = path.match(adminPattern);
  if (admin)
    return state.user?.role === 'ADMIN'
      ? shell(
          adminPage(
            admin[1] || 'books',
            api,
            esc,
            state.adminQuery,
            state.adminCategory,
            state.adminSort,
            state.adminPage,
          ),
        )
      : forbidden();
  const code = path.match(/^\/books\/qr\/(LUMEN-\d+)\/?$/i)?.[1];
  if (code)
    return detail(
      api.listBooks().find((book) => qrCode(book) === code.toUpperCase()),
    );
  const book = path.match(/^\/books\/(\d+)(\/read)?\/?$/);
  if (book)
    return book[2]
      ? state.user?.role === 'STUDENT'
        ? reader(findBook(book[1]))
        : forbidden()
      : detail(findBook(book[1]));
  return missing();
}

function render() {
  const version = ++routeVersion;
  for (const url of objectUrls) URL.revokeObjectURL(url);
  objectUrls.clear();
  const path = route();
  if (
    api &&
    state.user?.role === 'STUDENT' &&
    !api
      .listStudents()
      .some((student) => student.id === state.user.id && !student.blocked)
  )
    clearSession();
  if (
    api &&
    !state.user &&
    (/^\/admin(?:\/|$)/.test(path) ||
      path === '/profile' ||
      /^\/books\/\d+\/read\/?$/.test(path))
  ) {
    state.returnTo = path;
    navigate('/login');
    return;
  }
  if (api && state.user && path === '/login') {
    navigate(state.user.role === 'ADMIN' ? '/admin' : '/profile');
    return;
  }
  app.innerHTML = screen(path);
  loadCovers(app, version);
  const pdfView = document.querySelector('#pdf-view');
  const pdf = pdfView && findBook(path.match(/^\/books\/(\d+)/)?.[1])?.pdfId;
  if (pdf)
    getFile(pdf)
      .then((blob) => {
        if (version !== routeVersion) return;
        pdfView.innerHTML = blob
          ? pdfFrame(blobUrl(blob))
          : empty('Файл не найден');
      })
      .catch(() => {
        if (pdfView.isConnected)
          pdfView.innerHTML = empty('Не удалось открыть PDF');
      });
}

function blobUrl(blob) {
  const url = URL.createObjectURL(blob);
  objectUrls.add(url);
  return url;
}
function loadCovers(container, version = routeVersion) {
  for (const image of container.querySelectorAll('img')) {
    image.addEventListener(
      'error',
      () => {
        if (!image.src.endsWith('/cover.svg')) image.src = placeHolder;
      },
      { once: true },
    );
    if (image.dataset.cover)
      getFile(Number(image.dataset.cover))
        .then((blob) => {
          if (blob && version === routeVersion && image.isConnected)
            image.src = blobUrl(blob);
        })
        .catch(() => {});
  }
}
function flash(message) {
  clearTimeout(toastTimer);
  const old = document.querySelector('#notice');
  old?.remove();
  const toast = document.createElement('div');
  toast.id = 'notice';
  toast.className = 'toast success';
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  document.body.append(toast);
  toastTimer = setTimeout(() => toast.remove(), 2800);
}
function clearSession() {
  state.user = null;
  localStorage.removeItem(sessionKey);
}
function errorIn(form, message) {
  const error = form.querySelector('.form-error');
  error.textContent = message;
  error.hidden = false;
}
function refreshResults() {
  const results = document.querySelector('#catalog-results');
  if (results) {
    for (const image of results.querySelectorAll('img[src^="blob:"]')) {
      URL.revokeObjectURL(image.src);
      objectUrls.delete(image.src);
    }
    results.innerHTML = catalogResults();
    loadCovers(results);
  }
  const admin = document.querySelector('#admin-results');
  if (admin) {
    const template = document.createElement('template');
    const tab = route().match(adminPattern)?.[1] || 'books';
    template.innerHTML = adminPage(
      tab,
      api,
      esc,
      state.adminQuery,
      state.adminCategory,
      state.adminSort,
      state.adminPage,
    );
    admin.replaceWith(template.content.querySelector('#admin-results'));
  }
}
function updateSearch(key, input) {
  state[key] = input.value;
  state[key === 'query' ? 'page' : 'adminPage'] = 1;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(refreshResults, 320);
}

async function showDialog(action, id) {
  const book = findBook(id);
  const passwordPrompt = [
    'Сменить пароль',
    '<label>Текущий пароль<input type="password" name="current" autocomplete="current-password" required></label><label>Новый пароль<input type="password" name="password" minlength="4" maxlength="128" autocomplete="new-password" required></label><label>Повторите новый пароль<input type="password" name="repeat" autocomplete="new-password" required></label>',
    'Сохранить',
  ];
  const data =
    action === 'password'
      ? passwordPrompt
      : action === 'qr' && book
        ? [
            'QR-код книги',
            '<div id="qr-result" role="status">Создаём QR-код…</div>',
          ]
        : adminDialog(action, id, api, esc, formatDate);
  if (!data) return;
  const [title, content, submit] = data;
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  dialog.innerHTML = `<form data-dialog="${action}" data-id="${id ?? ''}"><h2 id="dialog-title">${esc(title)}</h2>${content}<p class="form-error" role="alert" hidden></p><div class="dialog-actions"><button class="btn subtle" type="button" data-close>${submit ? 'Отмена' : 'Закрыть'}</button>${submit ? `<button class="btn primary" type="submit">${submit}</button>` : ''}</div></form>`;
  app.append(dialog);
  dialog.addEventListener('close', () => dialog.remove());
  dialog.showModal();
  if (action === 'qr') {
    const url = new URL(appRoot);
    url.hash = `/books/qr/${qrCode(book)}`;
    const target = dialog.querySelector('#qr-result');
    try {
      const image = await QRCode.toDataURL(url.href, { width: 256 });
      target.innerHTML = `<img src="${image}" alt="QR-код для книги"><p><a href="${esc(url.href)}">Страница книги</a> · <a href="${image}" download="${qrCode(book)}.png">Скачать PNG</a></p>`;
    } catch {
      target.textContent = 'Не удалось создать QR-код';
    }
  }
}

function validateFiles(coverFile, pdfFile) {
  if (
    coverFile?.size &&
    (!['image/png', 'image/jpeg', 'image/webp'].includes(coverFile.type) ||
      coverFile.size > 5e6)
  )
    throw Error('Обложка: PNG, JPEG или WebP до 5 МБ');
  if (
    pdfFile?.size &&
    (pdfFile.type !== 'application/pdf' || pdfFile.size > 30e6)
  )
    throw Error('Книга: файл PDF до 30 МБ');
}

async function saveBook(id, formData, value) {
  const previous = findBook(id);
  const { title, author, category, description, year, copies } =
    Object.fromEntries(
      ['title', 'author', 'category', 'description', 'year', 'copies'].map(
        (key) => [key, value(key)],
      ),
    );
  const fields = {
    title,
    author,
    category,
    description,
    year: Number(year),
    copies: Number(copies),
  };
  const coverFile = formData.get('cover');
  const pdfFile = formData.get('pdf');
  validateFiles(coverFile, pdfFile);
  if (pdfFile?.size && (await pdfFile.slice(0, 5).text()) !== '%PDF-')
    throw Error('Выберите настоящий файл PDF');
  try {
    if (coverFile?.size) fields.coverId = await saveFile(coverFile);
    if (pdfFile?.size) {
      fields.pdfId = await saveFile(pdfFile);
      fields.demoPdf = false;
    }
    api.upsertBook(id, fields);
  } catch (error) {
    await removeFiles(fields.coverId, fields.pdfId);
    throw error;
  }
  await removeFiles(
    fields.coverId && previous?.coverId,
    fields.pdfId && previous?.pdfId,
  );
}

async function submitDialog(form) {
  const action = form.dataset.dialog;
  const id = form.dataset.id ? Number(form.dataset.id) : null;
  const formData = new FormData(form);
  const value = (name) => String(formData.get(name) ?? '').trim();
  const category = api.listCategories()[id];
  const button = form.querySelector('[type=submit]');
  if (!button || button.disabled) return;
  button.disabled = true;
  try {
    if (action === 'book') await saveBook(id, formData, value);
    else if (action === 'delete-book') {
      const book = findBook(id);
      api.deleteBook(id);
      await removeFiles(book?.coverId, book?.pdfId);
    } else if (action === 'category') api.saveCategory(category, value('name'));
    else if (action === 'delete-category') api.deleteCategory(category);
    else if (action === 'student')
      api.addStudent({
        name: value('name'),
        email: value('email'),
        group: value('group'),
        password: String(formData.get('password')),
      });
    else if (action === 'block') api.toggleStudent(id);
    else if (action === 'issue')
      api.issue(
        Number(value('userId')),
        Number(value('bookId')),
        Number(value('days')),
      );
    else if (action === 'return') api.returnLoan(id);
    else if (action === 'pay') api.payFine(id);
    else if (action === 'password') {
      if (formData.get('password') !== formData.get('repeat'))
        throw Error('Пароли не совпадают');
      api.changePassword(
        state.user.id,
        formData.get('current'),
        formData.get('password'),
      );
    }
    if (
      state.adminCategory &&
      !api.listCategories().includes(state.adminCategory)
    )
      state.adminCategory = '';
    if (state.category && !api.listCategories().includes(state.category))
      state.category = '';
    form.closest('dialog').close();
    render();
    flash('Готово');
  } catch (error) {
    errorIn(form, error.message);
    button.disabled = false;
  }
}

app.addEventListener('click', (event) => {
  const target = event.target.closest('button, a');
  if (!target) return;
  if (target.id === 'mobile-menu') {
    const menu = document.querySelector('#mobile-nav');
    menu.hidden = !menu.hidden;
    target.setAttribute('aria-expanded', String(!menu.hidden));
  }
  if (target.id === 'logout') {
    clearSession();
    state.returnTo = null;
    navigate('/');
    flash('Вы вышли из аккаунта');
  }
  if (target.dataset.demo) {
    const form = target.closest('form');
    form.elements.email.value = `${target.dataset.demo}@lumen.ru`;
    form.elements.password.value = 'lumen';
  }
  if (target.dataset.readLogin)
    state.returnTo = `/books/${target.dataset.readLogin}/read`;
  if (target.dataset.page) {
    state.page = Number(target.dataset.page);
    refreshResults();
  }
  if (target.dataset.adminPage) {
    state.adminPage = Number(target.dataset.adminPage);
    refreshResults();
  }
  if (target.hasAttribute('data-close')) target.closest('dialog').close();
  if (
    target.dataset.action &&
    (state.user?.role === 'ADMIN' ||
      (target.dataset.action === 'password' && state.user?.role === 'STUDENT'))
  ) {
    const id = target.dataset.id === '' ? null : Number(target.dataset.id);
    showDialog(target.dataset.action, id);
  }
});
app.addEventListener('input', (event) => {
  const input = event.target;
  if (input.id === 'search') updateSearch('query', input);
  if (input.id === 'admin-search') updateSearch('adminQuery', input);
  if (input.id === 'loan-student-search') {
    const select = input.form.elements.userId;
    for (const option of select.options)
      option.hidden =
        option.value !== '' &&
        !option.text.toLowerCase().includes(input.value.toLowerCase().trim());
    if (select.selectedOptions[0]?.hidden) select.value = '';
  }
});
app.addEventListener('change', (event) => {
  const key = {
    category: 'category',
    sort: 'sort',
    'admin-category': 'adminCategory',
    'admin-sort': 'adminSort',
  }[event.target.id];
  if (!key) return;
  state[key] = event.target.value;
  state[key.startsWith('admin') ? 'adminPage' : 'page'] = 1;
  refreshResults();
});
app.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;
  if (form.dataset.dialog) {
    submitDialog(form);
  } else if (form.id === 'login-form') {
    try {
      const user = api.login(
        form.elements.email.value,
        form.elements.password.value,
      );
      localStorage.setItem(sessionKey, JSON.stringify(user));
      state.user = user;
      const redirect =
        user.role === 'ADMIN'
          ? '/admin'
          : state.returnTo?.startsWith('/books/')
            ? state.returnTo
            : '/profile';
      state.returnTo = null;
      navigate(redirect);
      flash('Вы вошли в систему');
    } catch (error) {
      errorIn(form, error.message);
    }
  }
});

window.addEventListener('hashchange', () => {
  clearTimeout(searchTimer);
  state.adminQuery = '';
  state.adminPage = 1;
  render();
  window.scrollTo(0, 0);
});
render();
