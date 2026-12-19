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
        <p className="eyebrow">LUMEN LIBRARY</p>
        <h1>
          Ваше место для <em>чтения</em>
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
            <input required name="name" autoComplete="name" />
          </label>
        )}
        <label>
          Почта
          <input required type="email" name="email" autoComplete="email" />
        </label>
        <label>
          Пароль
          <input
            required
            type="password"
            name="password"
            minLength={register ? 8 : 4}
            maxLength={64}
            placeholder={register ? 'От 8 символов' : ''}
            autoComplete={register ? 'new-password' : 'current-password'}
          />
        </label>
        {register ? (
          <label>
            Повторите пароль
            <input required type="password" name="confirm" autoComplete="new-password" />
          </label>
        ) : (
          <div className="demo-accounts">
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
                {email} · lumen
              </button>
            ))}
          </div>
        )}
        {error && (
          <p role="alert" className="warn">
            {error}
          </p>
        )}
        <button disabled={busy} className="btn primary full">
          {register ? 'Зарегистрироваться' : 'Войти'}
        </button>
        <Link className="mt-4 block text-center text-link" to={register ? '/login' : '/register'}>
          {register ? 'Уже есть аккаунт? Войти' : 'Создать аккаунт'}
        </Link>
      </form>
    </section>
  );
}
