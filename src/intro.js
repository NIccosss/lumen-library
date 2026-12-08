export function home(shell, api, bookCard, icons) {
  const books = api.listBooks();
  const popularity = new Map();
  for (const loan of api.listLoans()) {
    popularity.set(loan.bookId, (popularity.get(loan.bookId) ?? 0) + 1);
  }
  const popular = [...books]
    .sort((a, b) => (popularity.get(b.id) ?? 0) - (popularity.get(a.id) ?? 0))
    .slice(0, 3);
  const recent = [...books]
    .sort((a, b) => b.added.localeCompare(a.added) || b.id - a.id)
    .slice(0, 3);
  const shelf = (title, items) =>
    `<section class="section new-section"><div class="section-head"><h2>${title}</h2><a class="text-link" href="#/books">Весь каталог ${icons.arrow}</a></div><div class="book-grid">${items.map(bookCard).join('') || '<p>Книг пока нет</p>'}</div></section>`;
  return shell(
    `<section class="hero"><div class="hero-copy"><p class="eyebrow">БИБЛИОТЕКА ДЛЯ ВДОХНОВЕНИЯ</p><h1>Найдите историю,<br><em>к которой хочется</em> вернуться.</h1><p class="lead">Читайте, исследуйте и берите книги с собой. Всё самое важное — в одном спокойном пространстве.</p><div class="hero-actions"><a class="btn primary" href="#/books">Открыть каталог ${icons.arrow}</a><a class="text-link" href="#/about">Как это работает?</a></div><div class="hero-note"><span class="note-icon">✦</span><span><strong>Читают сегодня</strong><br>Откройте книгу из нашей подборки</span></div></div><div class="hero-art"><div class="sun"></div><div class="book-stack"><div class="book-card book-a"><span>Дюна</span></div><div class="book-card book-b"><span>Тихая сила</span></div><div class="book-card book-c"><span>Маленький<br>принц</span></div></div><div class="art-caption">ИСТОРИИ, КОТОРЫЕ<br>ОСТАЮТСЯ С ВАМИ</div></div></section>${shelf('Популярные книги', popular)}${shelf('Новые книги', recent)}<section class="feature-strip"><div><p class="eyebrow">БИБЛИОТЕКА РЯДОМ</p><h2>Чтение без спешки</h2></div><p>Читайте онлайн, следите за сроками возврата и открывайте новые книги в своём ритме.</p><a class="btn outline" href="#/about">О библиотеке ${icons.arrow}</a></section>`,
  );
}
export function about(shell) {
  return shell(
    `<section class="about-card"><p class="eyebrow">О БИБЛИОТЕКЕ</p><h1>Место, где можно<br><em>замедлиться.</em></h1><p class="lead">Lumen — учебная библиотека для тех, кто любит хорошие истории и ясные интерфейсы. Мы помогаем находить книги, брать их без лишних шагов и возвращаться к чтению в удобный момент.</p><p>Это учебная версия. Адрес, часы работы и контакты пока не указаны.</p></section>`,
    '',
  );
}
