import './styles.css';
import { getBooks } from './api.js';

const state = {
  route: location.hash.slice(1) || '/',
  books: [],
  catalogError: '',
  catalogLoaded: false,
  menuOpen: false,
  category: 'Все категории',
  query: '',
  sort: 'popular',
  toast: null,
  user: JSON.parse(localStorage.getItem('lumen-user') || 'null'),
  loans: [
    { id: 1, bookId: 1, due: '2026-11-23', status: 'active', fine: 0 },
    { id: 2, bookId: 4, due: '2026-11-16', status: 'overdue', fine: 120 },
  ],
  adminTab: 'books',
};

const categories = ['Все категории', 'Классика', 'Роман', 'Психология', 'Фантастика'];
const icons = {
  book: '▣',
  search: '⌕',
  arrow: '→',
  calendar: '◷',
  check: '✓',
  lock: '◈',
  users: '♙',
  chart: '⌁',
  menu: '☰',
};

function navigate(route) {
  state.menuOpen = false;
  location.hash = route;
}
function esc(value) {
  return String(value).replace(
    /[&<>'"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;' })[c],
  );
}
function getBook(id) {
  return state.books.find((book) => book.id === Number(id));
}
function isStudent() {
  return state.user?.role === 'STUDENT';
}
function isAdmin() {
  return state.user?.role === 'ADMIN';
}
function role() {
  return state.user?.role || 'GUEST';
}
const routeRoles = [
  { test: (route) => route === '/profile' || /^\/books\/\d+\/read$/.test(route), roles: ['STUDENT'] },
  { test: (route) => route === '/admin', roles: ['ADMIN'] },
];
function canAccess(route) {
  const policy = routeRoles.find((rule) => rule.test(route));
  return !policy || policy.roles.includes(role());
}
function flash(message, type = 'success') {
  state.toast = { message, type };
  render();
  setTimeout(() => {
    state.toast = null;
    render();
  }, 2600);
}

function header() {
  return `<header class="topbar"><a class="brand" href="#/" aria-label="Lumen, на главную"><span class="brand-mark">${icons.book}</span><span>Lumen</span></a><nav class="nav ${state.menuOpen ? 'open' : ''}" id="site-nav"><a href="#/books">Каталог</a><a href="#/books/1">Новинки</a><a href="#/about">О библиотеке</a></nav><div class="header-actions"><button class="icon-btn mobile-only" id="menu-toggle" aria-label="Меню" aria-controls="site-nav" aria-expanded="${state.menuOpen}">${icons.menu}</button>${state.user ? `<button class="user-pill" onclick="navigate('${isAdmin() ? '/admin' : '/profile'}')"><span class="avatar">${state.user.name[0]}</span><span class="desktop-only">${esc(state.user.name)}</span></button>` : `<a class="login-link" href="#/login">Войти</a>`}</div></header>`;
}

function footer() {
  return `<footer><div class="footer-brand"><span class="brand-mark">${icons.book}</span><strong>Lumen</strong><span>Тихое место для больших историй.</span></div><div class="footer-links"><a href="#/books">Каталог</a><a href="#/about">О библиотеке</a><a href="#/login">Войти</a></div><small>© 2026 Lumen Library</small></footer>`;
}
function shell(content, title = '') {
  return `${header()}<main class="page">${title ? `<div class="page-heading"><div><p class="eyebrow">LUMEN LIBRARY</p><h1>${title}</h1></div></div>` : ''}${content}</main>${footer()}${state.toast ? `<div class="toast ${state.toast.type}"><span>${state.toast.type === 'error' ? '!' : icons.check}</span>${esc(state.toast.message)}</div>` : ''}`;
}

function home() {
  return shell(
    `<section class="hero"><div class="hero-copy"><p class="eyebrow">БИБЛИОТЕКА ДЛЯ ВДОХНОВЕНИЯ</p><h1>Найдите историю,<br><em>к которой хочется</em> вернуться.</h1><p class="lead">Читайте, исследуйте и берите книги с собой. Всё самое важное — в одном спокойном пространстве.</p><div class="hero-actions"><a class="btn primary" href="#/books">Открыть каталог ${icons.arrow}</a><a class="text-link" href="#/about">Как это работает?</a></div><div class="hero-note"><span class="note-icon">✦</span><span><strong>Читают сегодня</strong><br>1 248 студентов уже выбрали книгу</span></div></div><div class="hero-art"><div class="sun"></div><div class="book-stack"><div class="book-card book-a"><span>Дюна</span></div><div class="book-card book-b"><span>Тихая сила</span></div><div class="book-card book-c"><span>Маленький<br>принц</span></div></div><div class="art-caption">ИСТОРИИ, КОТОРЫЕ<br>ОСТАЮТСЯ С ВАМИ</div></div></section><section class="section new-section"><div class="section-head"><div><p class="eyebrow">ПОДБРАНО ДЛЯ ВАС</p><h2>Популярное сейчас</h2></div><a class="text-link" href="#/books">Весь каталог ${icons.arrow}</a></div><div class="book-grid">${state.books.slice(0, 3).map(bookCard).join('')}</div></section><section class="feature-strip"><div><p class="eyebrow">БИБЛИОТЕКА РЯДОМ</p><h2>Чтение без спешки</h2></div><p>Сохраняйте прогресс, следите за сроками возврата и открывайте новые книги в своём ритме.</p><a class="btn outline" href="#/login">Войти в кабинет ${icons.arrow}</a></section>`,
  );
}

function bookCard(book) {
  return `<article class="book-card-ui"><a href="#/books/${book.id}" class="cover-wrap"><img src="${book.cover}" alt="Обложка книги «${esc(book.title)}»"><span class="availability ${book.available ? '' : 'out'}">${book.available ? `${book.available} доступно` : 'Все выданы'}</span></a><div class="book-meta"><span class="category">${esc(book.category)}</span><h3><a href="#/books/${book.id}">${esc(book.title)}</a></h3><p>${esc(book.author)}</p><div class="book-bottom"><span>${book.year}</span><a class="circle-arrow" href="#/books/${book.id}">${icons.arrow}</a></div></div></article>`;
}

function catalog() {
  const filtered = state.books
    .filter(
      (b) =>
        (!state.query || `${b.title} ${b.author}`.toLowerCase().includes(state.query.toLowerCase())) &&
        (state.category === 'Все категории' || b.category === state.category),
    )
    .sort((a, b) => (state.sort === 'new' ? b.added.localeCompare(a.added) : a.title.localeCompare(b.title)));
  return shell(
    `<div class="catalog-toolbar"><div class="search-box"><span>${icons.search}</span><input id="search" value="${esc(state.query)}" placeholder="Поиск по названию или автору" aria-label="Поиск по названию или автору"></div><select id="category" aria-label="Категория">${categories.map((c) => `<option ${state.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select><select id="sort" aria-label="Сортировка"><option value="popular" ${state.sort === 'popular' ? 'selected' : ''}>По названию</option><option value="new" ${state.sort === 'new' ? 'selected' : ''}>Сначала новые</option></select></div><div class="catalog-summary"><p>${state.catalogLoaded ? (state.catalogError ? 'Ошибка загрузки: ' + esc(state.catalogError) : filtered.length + ' книг найдено') : 'Загружаем каталог…'}</p><span>Обновлено сегодня</span></div><div class="book-grid catalog-grid">${filtered.length ? filtered.map(bookCard).join('') : `<div class="empty-state"><span>⌕</span><h3>Ничего не нашли</h3><p>Попробуйте изменить запрос или фильтр.</p></div>`}</div>`,
    'Каталог книг',
  );
}

function bookDetail(id) {
  const book = getBook(id);
  if (!book) return notFound();
  const canRead = isStudent();
  return shell(
    `<div class="detail-layout"><div class="detail-cover"><img src="${book.cover}" alt="Обложка книги «${esc(book.title)}»"><span class="qr-label">QR · LUMEN-${String(book.id).padStart(3, '0')}</span></div><div class="detail-content"><span class="category">${esc(book.category)} · ${book.year}</span><h1>${esc(book.title)}</h1><p class="detail-author">${esc(book.author)}</p><p class="detail-description">${esc(book.description)}</p><div class="detail-info"><div><span>Доступно</span><strong>${book.available} из ${book.copies}</strong></div><div><span>Формат</span><strong>Печатная · PDF</strong></div><div><span>Код книги</span><strong>LUMEN-${String(book.id).padStart(3, '0')}</strong></div></div><div class="detail-actions">${canRead ? `<button class="btn primary" onclick="navigate('/books/${book.id}/read')">Читать онлайн ${icons.arrow}</button>` : `<a class="btn primary" href="#/login">Войти, чтобы читать ${icons.arrow}</a>`}${book.available ? `<button class="btn subtle" onclick="flash('Книга добавлена в список бронирования')">Забронировать</button>` : `<button class="btn subtle" disabled>Нет свободных копий</button>`}</div><p class="login-hint">${canRead ? 'Вы вошли как студент. Приятного чтения!' : 'Для чтения PDF войдите под учётной записью студента.'}</p></div></div>`,
    '',
  );
}

function reader(id) {
  const book = getBook(id);
  if (!book) return notFound();
  if (!isStudent()) return forbidden();
  return shell(
    `<div class="reader-head"><a class="back-link" href="#/books/${id}">← К информации о книге</a><span>${esc(book.title)}</span><button class="btn subtle">Сохранить прогресс</button></div><section class="reader"><aside class="reader-sidebar"><span class="eyebrow">СОДЕРЖАНИЕ</span><div class="toc active">Предисловие</div><div class="toc">Глава 1 · Знакомство</div><div class="toc">Глава 2 · Путешествие</div><div class="toc">Глава 3 · Возвращение</div><div class="reader-progress"><span>Ваш прогресс</span><strong>24%</strong><div class="progress"><i style="width:24%"></i></div></div></aside><article class="reader-paper"><p class="paper-kicker">${esc(book.category)} · ${book.year}</p><h1>${esc(book.title)}</h1><p class="paper-author">${esc(book.author)}</p><hr><p>Эта страница — демонстрация встроенного PDF-просмотрщика. Здесь пользователь может продолжить чтение с последней сохранённой страницы.</p><p>У каждой истории есть свой ритм. Иногда достаточно нескольких минут, чтобы остановиться, оглянуться и заметить важное между строк.</p><div class="quote">«Самое главное — то, чего не увидишь глазами.»<small>— из любимых заметок читателей Lumen</small></div><p>Листайте страницы, меняйте масштаб и возвращайтесь к чтению тогда, когда будет удобно.</p><div class="paper-page">Страница 12 <span>·</span> 48</div></article></section></main>${footer()}`,
  );
}

function login() {
  return shell(
    `<section class="auth-layout"><div class="auth-aside"><p class="eyebrow">ДОБРО ПОЖАЛОВАТЬ</p><h1>Ваше место<br>для <em>чтения</em>.</h1><p>Войдите, чтобы продолжить чтение, видеть свои книги и управлять выдачами.</p><div class="auth-quote">«Книга — это мечта, которую вы держите в руках.»<small>Нил Гейман</small></div></div><form class="auth-card" id="login-form"><div class="form-title"><span class="brand-mark">${icons.book}</span><h2>Вход в Lumen</h2><p>Используйте тестовый аккаунт для входа</p></div><label>Email<input name="email" type="email" placeholder="you@example.com" required></label><label>Пароль<input name="password" type="password" placeholder="••••••••" minlength="4" required></label><div class="demo-accounts"><button type="button" data-demo="student">Студент <span>student@lumen.ru / lumen</span></button><button type="button" data-demo="admin">Администратор <span>admin@lumen.ru / lumen</span></button></div><button class="btn primary full" type="submit">Войти ${icons.arrow}</button><p class="form-foot">Нет самостоятельной регистрации.<br>Аккаунт создаёт администратор.</p></form></section>`,
    '',
  );
}

function profile() {
  if (!state.user) return redirectLogin();
  const active = state.loans.filter((l) => l.status !== 'returned');
  return shell(
    `<section class="profile-top"><div class="profile-avatar">${state.user.name[0]}</div><div><p class="eyebrow">ЛИЧНЫЙ КАБИНЕТ</p><h1>Привет, ${esc(state.user.name.split(' ')[0])}</h1><p>Ваше чтение — в спокойном темпе.</p></div><button class="btn subtle" id="logout">Выйти</button></section><div class="profile-grid"><section class="panel loans-panel"><div class="panel-head"><div><p class="eyebrow">СЕЙЧАС У ВАС</p><h2>Книги на руках</h2></div><span class="count-badge">${active.length}</span></div>${active.map(loanRow).join('')}</section><aside class="panel status-panel"><p class="eyebrow">ВАШ СТАТУС</p><h2>Читатель</h2><div class="status-item"><span>Книг прочитано</span><strong>12</strong></div><div class="status-item"><span>Дней до возврата</span><strong>${Math.max(0, Math.ceil((new Date(active[0].due) - new Date()) / 86400000))}</strong></div><div class="status-item"><span>Текущие штрафы</span><strong class="${active.some((l) => l.fine) ? 'warn' : ''}">${active.reduce((sum, l) => sum + l.fine, 0)} ₽</strong></div><button class="btn outline full" onclick="navigate('/books')">Найти новую книгу ${icons.arrow}</button></aside></div><section class="panel history-panel"><div class="panel-head"><div><p class="eyebrow">ИСТОРИЯ</p><h2>Недавно возвращено</h2></div></div><div class="history-row"><span class="history-dot">✓</span><div><strong>Тихая сила</strong><small>Возвращено 2 ноября 2026</small></div><span class="tag green">Вовремя</span></div><div class="history-row"><span class="history-dot">✓</span><div><strong>Пикник на обочине</strong><small>Возвращено 18 октября 2026</small></div><span class="tag green">Вовремя</span></div></section>`,
    '',
  );
}
function loanRow(loan) {
  const b = getBook(loan.bookId);
  return `<div class="loan-row"><img src="${b.cover}" alt=""><div><strong>${esc(b.title)}</strong><small>${esc(b.author)}</small></div><div class="loan-due ${loan.status === 'overdue' ? 'overdue' : ''}"><span>${loan.status === 'overdue' ? 'Просрочено' : 'Вернуть до'}</span><strong>${new Date(loan.due).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</strong></div><a class="circle-arrow" href="#/books/${b.id}/read">${icons.arrow}</a></div>`;
}

function admin() {
  if (!isAdmin()) return forbidden();
  const tabs = [
    ['books', 'Книги'],
    ['categories', 'Категории'],
    ['students', 'Студенты'],
    ['loans', 'Выдача и возврат'],
  ];
  return shell(
    `<section class="admin-welcome"><div><p class="eyebrow">ПАНЕЛЬ УПРАВЛЕНИЯ</p><h1>Добрый день, ${esc(state.user.name.split(' ')[0])}</h1><p>Управляйте библиотекой в одном месте.</p></div><button class="btn subtle" id="logout">Выйти</button></section><div class="stats-grid"><div class="stat-card"><span>${icons.book}</span><p>Всего книг</p><strong>${state.books.length}</strong><small>+2 за месяц</small></div><div class="stat-card"><span>${icons.users}</span><p>На руках</p><strong>37</strong><small>из 86 копий</small></div><div class="stat-card"><span>${icons.chart}</span><p>Должников</p><strong>8</strong><small class="warn">2 требуют внимания</small></div><div class="stat-card"><span>₽</span><p>Штрафы</p><strong>4 280 ₽</strong><small>неоплачено</small></div></div><section class="admin-panel panel"><div class="tabs">${tabs.map(([id, label]) => `<button class="tab ${state.adminTab === id ? 'active' : ''}" data-tab="${id}">${label}</button>`).join('')}</div>${adminTabContent()}</section>`,
    '',
  );
}
function adminTabContent() {
  if (state.adminTab === 'books')
    return `<div class="table-head"><div><h2>Все книги</h2><p>Управление каталогом библиотеки</p></div><button class="btn primary" id="add-book">+ Добавить книгу</button></div><div class="table-wrap"><table><thead><tr><th>Книга</th><th>Категория</th><th>Копии</th><th>Статус</th><th></th></tr></thead><tbody>${state.books.map((b) => `<tr><td><div class="table-book"><img src="${b.cover}" alt=""><span><strong>${esc(b.title)}</strong><small>${esc(b.author)}</small></span></div></td><td>${esc(b.category)}</td><td>${b.available} / ${b.copies}</td><td><span class="tag ${b.available ? 'green' : 'yellow'}">${b.available ? 'Доступна' : 'Выдана'}</span></td><td><button class="more-btn" data-edit="${b.id}">•••</button></td></tr>`).join('')}</tbody></table></div>`;
  if (state.adminTab === 'categories')
    return `<div class="table-head"><div><h2>Категории</h2><p>Группируйте книги для удобного поиска</p></div><button class="btn primary" onclick="flash('Форма создания категории откроется в подключённом API')">+ Добавить категорию</button></div><div class="category-list">${categories
      .slice(1)
      .map(
        (c, i) =>
          `<div><span class="category-dot dot-${i}"></span><strong>${c}</strong><span>${state.books.filter((b) => b.category === c).length} книг</span><button class="more-btn">•••</button></div>`,
      )
      .join('')}</div>`;
  if (state.adminTab === 'students')
    return `<div class="table-head"><div><h2>Студенты</h2><p>Добавление, блокировка и история выдач</p></div><button class="btn primary" onclick="flash('Новый студент будет создан после подключения API')">+ Добавить студента</button></div><div class="student-list"><div class="student-row"><span class="avatar">АК</span><div><strong>Анна Ким</strong><small>anna@lumen.ru · ИТ-21</small></div><span class="tag green">Активен</span><button class="more-btn">•••</button></div><div class="student-row"><span class="avatar lilac">ДМ</span><div><strong>Дмитрий Морозов</strong><small>dmitry@lumen.ru · ДИЗ-22</small></div><span class="tag red">Заблокирован</span><button class="more-btn">•••</button></div></div>`;
  return `<div class="table-head"><div><h2>Выдача и возврат</h2><p>Активные выдачи и должники</p></div><button class="btn primary" onclick="flash('Выдача книги будет сохранена через API')">+ Оформить выдачу</button></div><div class="loan-admin-list">${state.loans
    .map((l) => {
      const b = getBook(l.bookId);
      return `<div class="admin-loan"><div><strong>${b.title}</strong><small>Анна Ким · до ${l.due}</small></div><span class="tag ${l.status === 'overdue' ? 'red' : 'green'}">${l.status === 'overdue' ? 'Просрочено' : 'Активна'}</span><button class="btn subtle small" onclick="flash('Возврат отмечен, штраф рассчитан сервером')">Принять возврат</button></div>`;
    })
    .join('')}</div>`;
}

function about() {
  return shell(
    `<section class="about-card"><p class="eyebrow">О БИБЛИОТЕКЕ</p><h1>Место, где можно<br><em>замедлиться.</em></h1><p class="lead">Lumen — учебная библиотека для тех, кто любит хорошие истории и ясные интерфейсы. Мы помогаем находить книги, брать их без лишних шагов и возвращаться к чтению в удобный момент.</p><div class="about-stats"><div><strong>4 800+</strong><span>книг в каталоге</span></div><div><strong>1 248</strong><span>активных читателей</span></div><div><strong>08:00—22:00</strong><span>работаем каждый день</span></div></div></section>`,
    '',
  );
}
function notFound() {
  return shell(
    `<div class="empty-state large"><span>404</span><h2>Страница не найдена</h2><p>Похоже, такой страницы пока нет.</p><a class="btn primary" href="#/">На главную ${icons.arrow}</a></div>`,
    '',
  );
}
function forbidden() {
  return shell(
    `<div class="empty-state large"><span>${icons.lock}</span><h2>Нет доступа</h2><p>Войдите с подходящей ролью, чтобы открыть эту страницу.</p><a class="btn primary" href="#/login">Перейти ко входу ${icons.arrow}</a></div>`,
    '',
  );
}
function redirectLogin() {
  navigate('/login');
  return '';
}

function render() {
  const path = state.route;
  let html = !canAccess(path)
    ? forbidden()
    : path === '/'
      ? home()
      : path === '/books'
        ? catalog()
        : path === '/login'
          ? login()
          : path === '/profile'
            ? profile()
            : path === '/admin'
              ? admin()
              : path === '/about'
                ? about()
                : path.startsWith('/books/') && path.endsWith('/read')
                  ? reader(path.split('/')[2])
                  : path.startsWith('/books/')
                    ? bookDetail(path.split('/')[2])
                    : notFound();
  document.querySelector('#app').innerHTML = html;
  bind();
}
function bind() {
  document.querySelector('#menu-toggle')?.addEventListener('click', () => {
    state.menuOpen = !state.menuOpen;
    render();
  });
  document.querySelector('#search')?.addEventListener('input', (e) => {
    state.query = e.target.value;
    render();
    document.querySelector('#search')?.focus();
  });
  document.querySelector('#category')?.addEventListener('change', (e) => {
    state.category = e.target.value;
    render();
  });
  document.querySelector('#sort')?.addEventListener('change', (e) => {
    state.sort = e.target.value;
    render();
  });
  document.querySelector('#login-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const email = data.get('email');
    const role = email === 'admin@lumen.ru' ? 'ADMIN' : email === 'student@lumen.ru' ? 'STUDENT' : null;
    if (!role || data.get('password') !== 'lumen') {
      flash('Неверный логин или пароль', 'error');
      return;
    }
    state.user = { name: role === 'ADMIN' ? 'Мария Орлова' : 'Алексей Смирнов', role };
    localStorage.setItem('lumen-user', JSON.stringify(state.user));
    flash('Вы вошли в систему');
    setTimeout(() => navigate(role === 'ADMIN' ? '/admin' : '/profile'), 500);
  });
  document.querySelectorAll('[data-demo]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const admin = btn.dataset.demo === 'admin';
      document.querySelector('[name=email]').value = admin ? 'admin@lumen.ru' : 'student@lumen.ru';
      document.querySelector('[name=password]').value = 'lumen';
    }),
  );
  document.querySelector('#logout')?.addEventListener('click', () => {
    state.user = null;
    localStorage.removeItem('lumen-user');
    flash('Вы вышли из аккаунта');
    navigate('/');
  });
  document.querySelectorAll('[data-tab]').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.adminTab = btn.dataset.tab;
      render();
    }),
  );
  document
    .querySelector('#add-book')
    ?.addEventListener('click', () => flash('Форма добавления книги будет подключена к API'));
  document
    .querySelectorAll('[data-edit]')
    .forEach((btn) =>
      btn.addEventListener('click', () => flash('Редактирование книги будет подключено к API')),
    );
}
window.addEventListener('hashchange', () => {
  state.route = location.hash.slice(1) || '/';
  state.menuOpen = false;
  render();
});
window.navigate = navigate;
window.flash = flash;
render();
getBooks()
  .then((books) => {
    state.books = books;
    state.catalogLoaded = true;
    render();
  })
  .catch((error) => {
    state.catalogError = error.message;
    state.catalogLoaded = true;
    render();
  });
