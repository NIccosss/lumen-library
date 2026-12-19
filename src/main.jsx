import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import Auth from './Auth';
import { Grid, Catalog, Detail } from './Books';
import { getBooks } from './api';
import './styles.css';

const demoMode = import.meta.env.VITE_USE_MOCKS !== 'false';
function Missing({ denied = false }) {
  return (
    <section className="about-card">
      <p className="eyebrow">{denied ? '403' : '404'}</p>
      <h1>{denied ? 'Нет доступа' : 'Страница не найдена'}</h1>
      <Link className="btn primary" to="/">
        На главную
      </Link>
    </section>
  );
}
function Home({ books }) {
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">БИБЛИОТЕКА ДЛЯ ВДОХНОВЕНИЯ</p>
          <h1>
            Найдите историю,
            <br />
            <em>к которой хочется</em> вернуться.
          </h1>
          <div className="hero-actions">
            <Link className="btn primary" to="/books">
              Открыть каталог →
            </Link>
            <Link to="/about">Как это работает?</Link>
          </div>
        </div>
        <div className="hero-art">
          <div className="sun" />
          <div className="book-stack">
            {books.slice(0, 3).map((b, i) => (
              <div key={b.id} className={'book-card book-' + 'abc'[i]}>
                {b.title}
              </div>
            ))}
          </div>
        </div>
      </section>
      <h2>Популярное сейчас</h2>
      <Grid books={books.slice(0, 3)} />
      <h2 className="mt-12">Новые поступления</h2>
      <Grid books={[...books].sort((a, b) => String(b.added).localeCompare(String(a.added))).slice(0, 3)} />
    </>
  );
}
// Проверка роли управляет показом страниц. Реальные права должен проверять сервер.
function Guard({ user, role, children }) {
  if (!user) return <Navigate to="/login" replace />;
  return user.role === role ? children : <Missing denied />;
}
function Account({ user, books, admin, loans, change }) {
  const [tab, select] = useState('Книги');
  const active = loans.filter((l) => !l.returned);
  const rows = (list) =>
    list.map((l) => (
      <div className="ledger" key={l.id}>
        <Link to={'/books/' + l.id}>{books.find((b) => b.id === l.id)?.title || 'Книга №' + l.id}</Link>
        <span className={l.returned ? 'good' : l.fine ? 'late' : 'soon'}>
          {l.returned ? 'Возвращено' : 'До ' + l.due + ' · штраф ' + l.fine + ' ₽'}
        </span>
        {admin && !l.returned && (
          <button
            className="btn subtle"
            onClick={() =>
              window.confirm('Принять возврат книги?') &&
              change(loans.map((item) => (item === l ? { ...item, returned: true } : item)))
            }
          >
            Принять возврат
          </button>
        )}
      </div>
    ));
  return (
    <section className="py-12">
      <div className="identity">
        <span>{user.name[0]}</span>
        <div>
          <p className="eyebrow">{admin ? 'Администратор' : 'Мои книги'}</p>
          <h2>{admin ? 'Панель управления' : user.name}</h2>
          <small>{user.email}</small>
        </div>
      </div>
      {admin ? (
        <>
          <div className="tabs">
            {['Книги', 'Категории', 'Студенты', 'Выдачи'].map((t) => (
              <button className={'tab ' + (t === tab ? 'active' : '')} key={t} onClick={() => select(t)}>
                {t}
              </button>
            ))}
          </div>
          <div className="panel">
            {tab === 'Книги' ? (
              books.map((b) => (
                <p className="ledger" key={b.id}>
                  <img src={b.cover} alt="" />
                  <Link to={'/books/' + b.id}>
                    {b.title}
                    <small>{b.author}</small>
                  </Link>{' '}
                  <span className={b.available ? 'good' : 'late'}>
                    Свободно {b.available}/{b.copies}
                  </span>
                </p>
              ))
            ) : tab === 'Категории' ? (
              [...new Set(books.map((b) => b.category))].map((c) => (
                <p className="ledger" key={c}>
                  {c} — {books.filter((b) => b.category === c).length}
                </p>
              ))
            ) : tab === 'Студенты' ? (
              <p>Алексей Смирнов · student@lumen.ru</p>
            ) : (
              <>
                <h3>Алексей Смирнов</h3>
                {rows(loans)}
              </>
            )}
          </div>
        </>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          <article className="panel">
            <h3>Книги на руках</h3>
            {active.length ? (
              rows(active)
            ) : (
              <Link className="empty" to="/books">
                У вас пока нет книг · Открыть каталог →
              </Link>
            )}
            <p>Штрафы — {active.reduce((sum, l) => sum + l.fine, 0)} ₽</p>
          </article>
          <article className="panel">
            <h3>История возвратов</h3>
            {loans.some((l) => l.returned) ? (
              rows(loans.filter((l) => l.returned))
            ) : (
              <p className="empty">Здесь появятся возвращённые книги</p>
            )}
          </article>
        </div>
      )}
    </section>
  );
}
function App() {
  // Сессия переживает обновление страницы. Пароль в объект пользователя не входит.
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('lumen-user') || 'null'));
  function login(value) {
    localStorage.setItem('lumen-user', JSON.stringify(value));
    setUser(value);
  }
  const [books, save] = useState(null);
  const [error, fail] = useState('');
  const [loans, change] = useState([
    { id: 1, due: '2026-11-23', fine: 0 },
    { id: 4, due: '2026-11-16', fine: 120 },
    { id: 3, returned: true },
    { id: 5, returned: true },
  ]);
  // Пустой массив зависимостей запускает загрузку при первом появлении компонента.
  useEffect(() => {
    getBooks()
      .then(save)
      .catch((e) => fail(e.message));
  }, []);
  const { pathname } = useLocation();
  useEffect(() => void window.scrollTo({ top: 0, behavior: 'instant' }), [pathname]);
  const status = error ? (
    <p role="alert">{error}</p>
  ) : !books ? (
    <p className="animate-pulse py-12" role="status">
      Загрузка…
    </p>
  ) : null;
  const admin = user?.role === 'ADMIN';
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-rose-100 px-5 py-5 md:px-16">
        <Link className="brand" to="/">
          <span className="brand-mark">L</span> Lumen
        </Link>
        <nav className="flex flex-wrap items-center gap-4 text-sm">
          <Link to="/books">Каталог</Link>
          <Link to="/about">О библиотеке</Link>
          {user ? (
            <>
              <Link to={admin ? '/admin' : '/profile'}>{user.name}</Link>
              <Link onClick={() => login(null)} to="/">
                Выйти
              </Link>
            </>
          ) : (
            <>
              <Link to="/login">Войти</Link>
              {demoMode && (
                <Link className="btn primary" to="/register">
                  Регистрация
                </Link>
              )}
            </>
          )}
        </nav>
      </header>
      <main className="page">
        <Routes>
          <Route path="/" element={status || <Home books={books} />} />
          <Route path="/books" element={status || <Catalog books={books} />} />
          <Route
            path="/books/qr/:code"
            element={status || <Detail key={pathname} books={books} user={user} />}
          />{' '}
          <Route path="/books/:id" element={status || <Detail key={pathname} books={books} user={user} />} />
          <Route
            path="/books/:id/read"
            element={
              <Guard user={user} role="STUDENT">
                {status || <Detail key={pathname} books={books} user={user} read />}
              </Guard>
            }
          />
          <Route
            path="/register"
            element={
              !demoMode ? (
                <Missing />
              ) : user ? (
                <Navigate replace to={admin ? '/admin' : '/profile'} />
              ) : (
                <Auth key="signup" register onLogin={login} />
              )
            }
          />
          <Route
            path="/login"
            element={
              user ? (
                <Navigate replace to={admin ? '/admin' : '/profile'} />
              ) : (
                <Auth key="login" onLogin={login} />
              )
            }
          />
          {['ADMIN', 'STUDENT'].map((role) => (
            <Route
              key={role}
              path={role === 'ADMIN' ? '/admin/*' : '/profile'}
              element={
                <Guard user={user} role={role}>
                  {status || (
                    <Account
                      user={user}
                      admin={admin}
                      books={books}
                      loans={admin || user?.email === 'student@lumen.ru' ? loans : []}
                      change={change}
                    />
                  )}
                </Guard>
              }
            />
          ))}
          <Route
            path="/about"
            element={
              <section className="about-card">
                <h1>О библиотеке</h1>
                <p>
                  Выберите книгу в каталоге. Поделитесь карточкой через QR-код или войдите как студент для
                  чтения фрагмента.
                </p>
              </section>
            }
          />
          <Route path="*" element={<Missing />} />
        </Routes>
      </main>
      <footer>
        © Lumen Library <Link to="/books">Каталог</Link>
      </footer>
    </>
  );
}
// HashRouter сохраняет старые ссылки вида #/books/1.
createRoot(document.getElementById('app')).render(
  <HashRouter>
    <App />
  </HashRouter>,
);
