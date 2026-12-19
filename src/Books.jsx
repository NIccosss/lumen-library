import React, { useEffect, useState } from 'react';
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
  const [page, setPage] = useState(1);
  const [term, setTerm] = useState('');
  // При быстром наборе отменяем предыдущий таймер поиска.
  useEffect(() => {
    const timer = setTimeout(() => {
      setTerm(query);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [query]);
  const results = books
    .filter(
      (b) =>
        (!category || b.category === category) &&
        (b.title + ' ' + b.author).toLowerCase().includes(term.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === 'new' ? String(b.added).localeCompare(String(a.added)) : a.title.localeCompare(b.title, 'ru'),
    );
  return (
    <section className="py-12">
      <p className="eyebrow">Коллекция Lumen</p>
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
        <select
          aria-label="Категория"
          value={category}
          onChange={(e) => {
            choose(e.target.value);
            setPage(1);
          }}
        >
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
      <Grid books={results.slice((page - 1) * 3, page * 3)} />
      {results.length > 3 && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: Math.ceil(results.length / 3) }, (_, i) => (
            <button
              key={i}
              className={'btn ' + (page === i + 1 ? 'primary' : 'subtle')}
              onClick={() => setPage(i + 1)}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
export function Detail({ books, user, read = false }) {
  // Параметр маршрута всегда строка. QR ведёт на публичную карточку даже без входа.
  const { id: routeId, code } = useParams();
  const b = books.find((book) =>
    code ? String(book.qrCode ?? book.id) === code : String(book.id) === routeId,
  );
  const id = b?.id;
  const key = 'progress:' + user?.email + ':' + id;
  const [page, setPage] = useState(() => Number(localStorage.getItem(key) || 1));
  const [reserved, reserve] = useState(false);
  if (!b) return <h2>Книга не найдена</h2>;
  if (read)
    return (
      <section className="reader">
        <aside className="reader-progress">
          <Link to={'/books/' + id}>← К книге</Link>
          <p>Страница {page} из 2</p>
          <progress value={page} max="2" />
        </aside>
        <article className="reader-paper">
          <p className="paper-kicker">Фрагмент · {b.author}</p>
          <h2>{b.title}</h2>
          <hr />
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
        <p className="detail-description">{b.description}</p>
        <p>
          Доступно {b.available} из {b.copies}
        </p>
        <div className="flex flex-wrap gap-3">
          {user?.role === 'STUDENT' ? (
            <Link className="btn primary" to={'/books/' + id + '/read'}>
              Читать онлайн
            </Link>
          ) : (
            <Link to="/login" className="btn primary">
              Войдите, чтобы читать онлайн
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
          value={location.href.split('#')[0] + '#/books/qr/' + encodeURIComponent(b.qrCode ?? id)}
        />
      </div>
    </section>
  );
}
