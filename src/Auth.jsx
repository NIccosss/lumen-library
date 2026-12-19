import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { hash, compare } from 'bcryptjs';

// Демо-аккаунты доступны сразу. Новые читатели получают только роль студента.
const demo = {
  'admin@lumen.ru': { name: 'Мария Орлова', role: 'ADMIN' },
  'student@lumen.ru': { name: 'Алексей Смирнов', role: 'STUDENT' },
};
export default function Auth({ register, onLogin }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const go = useNavigate();
  async function submit(e) {
    e.preventDefault();
    const { email, password, name, confirm } = Object.fromEntries(new FormData(e.currentTarget));
    const id = email.trim().toLowerCase();
    const key = 'reader:' + id;
    setBusy(true);
    try {
      let account = demo[id] || JSON.parse(localStorage.getItem(key));
      if (register) {
        if (account) return setError('Этот адрес уже зарегистрирован');
        if (!name.trim()) return setError('Введите имя');
        if (password !== confirm) return setError('Пароли не совпадают');
        // Храним хеш для сравнения при следующем входе. Для реального сервиса нужен сервер.
        account = { name: name.trim(), role: 'STUDENT', digest: await hash(password, 10) };
        if (localStorage.getItem(key)) return setError('Адрес уже занят');
        localStorage.setItem(key, JSON.stringify(account));
      } else if (!account || !(demo[id] ? password === 'lumen' : await compare(password, account.digest))) {
        return setError('Неверная почта или пароль');
      }
      onLogin({ name: account.name, role: account.role, email: id });
      go(account.role === 'ADMIN' ? '/admin' : '/profile', { replace: true });
    } catch {
      setError('Проверьте доступ к хранилищу браузера');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="auth-layout">
      <div className="auth-aside">
        <svg className="still" viewBox="0 0 340 192" aria-hidden="true">
          <circle cx="180" cy="105" r="85" fill="#ffdda9" />
          <g stroke="#564459" strokeWidth="2" strokeLinejoin="round">
            <path
              fill="#99b39c"
              d="M93 175Q28 146 29 91Q70 96 86 154Q52 55 88 41Q120 103 93 175M249 172Q248 84 301 69Q300 126 249 172"
            />
            <rect x="78" y="145" width="195" height="31" rx="8" fill="#b1a3cd" />
            <path fill="#fff6dd" d="M90 151H271V170H90Q82 160 90 151" />
            <path fill="#d68a7b" d="M66 108H235Q255 123 235 144H66Z" />
            <path fill="#fff6dd" d="M66 114H225Q239 126 225 138H66Z" />
            <path fill="#a26570" d="M106 125H121V158L113 152L106 158Z" />
            <path fill="none" strokeWidth="5" d="M209 67Q253 63 230 89L204 93" />
            <path fill="#fffaf1" d="M140 59H216Q214 107 178 108Q140 106 140 59Z" />
            <path
              fill="none"
              strokeLinecap="round"
              d="M166 46C150 30 184 26 167 10M186 45C172 34 201 26 188 14M27 176H315"
            />
          </g>
          <path
            fill="#ac6674"
            d="M178 94Q155 75 178 79Q201 75 178 94M260 10L265 30L281 35L265 40L260 60L255 40L239 35L255 30Z"
          />
        </svg>
        <p className="eyebrow">LUMEN LIBRARY</p>
        <h1>
          {register ? 'Начните свою' : 'Вернитесь в'} <em>{register ? 'историю' : 'библиотеку'}</em>
        </h1>
        <p>
          {register
            ? 'Учебный аккаунт сохраняется только в этом браузере. Используйте отдельный пароль.'
            : 'Войдите, чтобы открыть свои книги.'}
        </p>
      </div>
      <form className="auth-card" onSubmit={submit}>
        <h2>{register ? 'Регистрация' : 'Вход'}</h2>
        {register && (
          <label>
            Имя
            <input required placeholder="Ваше имя" name="name" autoComplete="name" />
          </label>
        )}
        <label>
          Почта
          <input required placeholder="name@example.com" type="email" name="email" autoComplete="email" />
        </label>
        <label>
          Пароль
          <input
            required
            type="password"
            name="password"
            minLength={register ? 8 : 4}
            maxLength={64}
            placeholder={register ? 'От 8 символов' : 'Ваш пароль'}
            autoComplete={register ? 'new-password' : 'current-password'}
          />
        </label>
        {register ? (
          <label>
            Повторите пароль
            <input
              required
              type="password"
              placeholder="Ещё раз"
              name="confirm"
              autoComplete="new-password"
            />
          </label>
        ) : (
          import.meta.env.VITE_USE_MOCKS !== 'false' && (
            <div className="demo-accounts">
              <strong>Заполнить для демовхода</strong>
              {Object.keys(demo).map((email) => (
                <button
                  key={email}
                  type="button"
                  onClick={(e) => {
                    const fields = e.currentTarget.form.elements;
                    fields.email.value = email;
                    fields.password.value = 'lumen';
                  }}
                >
                  {demo[email].role === 'ADMIN' ? 'Администратор' : 'Студент'} <span>↗</span>
                </button>
              ))}
            </div>
          )
        )}
        {error && (
          <p role="alert" className="warn">
            {error}
          </p>
        )}
        <button disabled={busy} className="btn primary full">
          {register ? 'Зарегистрироваться' : 'Войти'}
        </button>
        {import.meta.env.VITE_USE_MOCKS !== 'false' && (
          <Link className="mt-4 block text-center text-link" to={register ? '/login' : '/register'}>
            {register ? 'Уже есть аккаунт? Войти' : 'Создать аккаунт'}
          </Link>
        )}
      </form>
    </section>
  );
}
