export const initialBooks = [
  {
    id: 1,
    title: 'Маленький принц',
    author: 'Антуан де Сент-Экзюпери',
    category: 'Классика',
    year: 1943,
    copies: 4,
    available: 2,
    cover:
      'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=600&q=80',
    description:
      'Тёплая философская история о дружбе, ответственности и умении видеть сердцем.',
    added: '2026-10-10',
  },
  {
    id: 2,
    title: 'Атлант расправил плечи',
    author: 'Айн Рэнд',
    category: 'Роман',
    year: 1957,
    copies: 3,
    available: 0,
    cover:
      'https://images.unsplash.com/photo-1511108690759-009324a90311?auto=format&fit=crop&w=600&q=80',
    description:
      'Большой роман о свободе, выборе и цене личной ответственности.',
    added: '2026-09-14',
  },
  {
    id: 3,
    title: 'Тихая сила',
    author: 'Сьюзан Кейн',
    category: 'Психология',
    year: 2012,
    copies: 5,
    available: 5,
    cover:
      'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=600&q=80',
    description: 'Книга о силе интровертов и внимательном отношении к себе.',
    added: '2026-08-22',
  },
  {
    id: 4,
    title: 'Дюна',
    author: 'Фрэнк Герберт',
    category: 'Фантастика',
    year: 1965,
    copies: 2,
    available: 1,
    cover:
      'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=600&q=80',
    description: 'Эпическая история о пустынной планете, власти и предвидении.',
    added: '2026-07-30',
  },
  {
    id: 5,
    title: 'Пикник на обочине',
    author: 'Аркадий и Борис Стругацкие',
    category: 'Фантастика',
    year: 1972,
    copies: 4,
    available: 3,
    cover:
      'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=600&q=80',
    description: 'Загадочная повесть о Зоне, желаниях и человеческой природе.',
    added: '2026-06-18',
  },
  {
    id: 6,
    title: '451 градус по Фаренгейту',
    author: 'Рэй Брэдбери',
    category: 'Классика',
    year: 1953,
    copies: 3,
    available: 2,
    cover:
      'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=600&q=80',
    description:
      'Антиутопия о мире, который разучился читать и задавать вопросы.',
    added: '2026-05-02',
  },
];

export function newestFirst(a, b) {
  return b.added.localeCompare(a.added) || b.id - a.id;
}
