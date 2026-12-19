import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';

// Родитель передаёт массив через props. Ключ id связывает карточку с конкретной книгой.
export function Grid({ books }) {
  return (
    <div className="book-grid">
      {books.map((b) => (
        <article key={b.id}>
          <Link to={'/books/' + b.id} className="cover-wrap">
            <img src={b.cover} alt={b.title} />
            <span className={'availability ' + (!b.available ? 'out' : '')}>
              {b.available ? b.available + ' доступно' : 'Все выданы'}
            </span>
          </Link>
          <div className="book-meta">
            <span className="category">{b.category}</span>
            <h3>
              <Link to={'/books/' + b.id}>{b.title}</Link>
            </h3>
            <p>
              {b.author} · {b.year}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}
export function Catalog({ books }) {
  // React хранит ввод между обновлениями. filter создаёт отдельный массив, поэтому sort не меняет исходный каталог.
  const [query, search] = useState('');
  const [category, choose] = useState('');
  const [sort, order] = useState('title');
  const results = books
    .filter(
      (b) =>
        (!category || b.category === category) &&
        (b.title + ' ' + b.author).toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === 'new' ? String(b.added).localeCompare(String(a.added)) : a.title.localeCompare(b.title, 'ru'),
    );
  return (
    <section className="py-12">
      <h1>Каталог книг</h1>
      <div className="catalog-toolbar">
        <div className="search-box">
          <input
            dir="ltr"
            aria-label="Поиск"
            placeholder="Название или автор"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <select aria-label="Категория" value={category} onChange={(e) => choose(e.target.value)}>
          <option value="">Все категории</option>
          {[...new Set(books.map((b) => b.category))].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select aria-label="Сортировка" value={sort} onChange={(e) => order(e.target.value)}>
          <option value="title">По названию</option>
          <option value="new">Сначала новые</option>
        </select>
      </div>
      <p aria-live="polite">{results.length ? 'Найдено книг — ' + results.length : 'Ничего не найдено'}</p>
      <Grid books={results} />
    </section>
  );
}
export function Detail({ books, user, read = false }) {
  // Параметр маршрута всегда строка. QR ведёт на публичную карточку даже без входа.
  const { id } = useParams();
  const b = books.find((book) => String(book.id) === id);
  const key = 'progress:' + user?.email + ':' + id;
  const [page, setPage] = useState(() => Number(localStorage.getItem(key) || 1));
  const [reserved, reserve] = useState(false);
  if (!b) return <h2>Книга не найдена</h2>;
  if (read)
    return (
      <section className="reader">
        <aside>
          <Link to={'/books/' + id}>← К книге</Link>
          <p>Страница {page} из 2</p>
          <progress value={page} max="2" />
        </aside>
        <article className="reader-paper">
          <h2>{b.title}</h2>
          <p>
            {page === 1 ? b.description : 'Конец демонстрационного фрагмента. Полный текст пока недоступен.'}
          </p>
          <button
            className="btn primary"
            onClick={() => {
              localStorage.setItem(key, 3 - page);
              setPage(3 - page);
            }}
          >
            {page === 1 ? 'Далее' : 'Назад'}
          </button>
        </article>
      </section>
    );
  return (
    <section className="detail-layout">
      <div className="detail-cover">
        <img src={b.cover} alt={b.title} />
      </div>
      <div className="detail-content">
        <span>
          {b.category} · {b.year}
        </span>
        <h1>{b.title}</h1>
        <p>{b.author}</p>
        <p>{b.description}</p>
        <p>
          Доступно {b.available} из {b.copies}
        </p>
        <div className="flex flex-wrap gap-3">
          {user?.role === 'STUDENT' ? (
            <Link className="btn primary" to="read">
              Читать онлайн
            </Link>
          ) : (
            <Link to="/login" className="btn primary">
              Войти как студент
            </Link>
          )}
          <button className="btn subtle" disabled={!b.available || reserved} onClick={() => reserve(true)}>
            {reserved ? 'Бронь (демо)' : 'Забронировать'}
          </button>
        </div>
        <QRCodeSVG
          className="mt-6"
          size={112}
          marginSize={4}
          value={location.href.split('#')[0] + '#/books/' + id}
        />
      </div>
    </section>
  );
}
