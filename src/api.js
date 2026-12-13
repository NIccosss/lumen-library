const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const useMocks = import.meta.env.VITE_USE_MOCKS !== 'false';

export async function getBooks() {
  const url = useMocks ? '/demo/books.json' : `${apiBase}/books`;
  if (!useMocks && !apiBase) throw new Error('VITE_API_URL не задан');
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Не удалось загрузить каталог (${response.status})`);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error('Сервер вернул неверный формат каталога');
  return data;
}

