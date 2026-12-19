# Lumen

Онлайн-библиотека на React, React Router, Tailwind CSS и Vite.

Запуск в PowerShell

```
npm.cmd ci
npm.cmd run dev
```

main.jsx подключает маршруты и кабинеты, Auth.jsx отвечает за вход и регистрацию, Books.jsx — за каталог, QR и чтение. api.js загружает public/demo/books.json или GET /books при VITE_USE_MOCKS=false и заданном VITE_API_URL.

Демо-вход через student@lumen.ru или admin@lumen.ru с паролем lumen. Регистрация студента, сеанс и прогресс хранятся в браузере. Используйте тестовые данные. Выдачи, возвраты и бронь демонстрационные, без записи на сервер.
