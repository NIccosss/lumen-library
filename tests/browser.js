import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const previewBase = process.env.LUMEN_PREVIEW_BASE || '/';
const origin = 'http://127.0.0.1:4173' + previewBase.replace(/\/$/, '');
const server = spawn(
  process.execPath,
  [
    'node_modules/vite/bin/vite.js',
    'preview',
    '--host',
    '127.0.0.1',
    '--port',
    '4173',
    '--strictPort',
    '--base',
    previewBase,
  ],
  { stdio: 'inherit' },
);
let browser;

try {
  let ready = false;
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      ready = (await fetch(origin + '/')).ok;
    } catch {
      ready = false;
    }
    if (ready) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.ok(ready);
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--no-sandbox'],
  });
  const desktop = await browser.newPage();
  const screenshotDir = process.env.SCREENSHOT_DIR;
  async function screenshot(page, name) {
    if (!screenshotDir) return;
    await mkdir(screenshotDir, { recursive: true });
    await page.screenshot({
      path: join(screenshotDir, name + '.jpg'),
      quality: 57,
    });
  }
  const errors = [];
  desktop.on('pageerror', (error) => errors.push(error.message));
  const visit = (path) => desktop.goto(origin + '/#' + path);
  const heading = (name) =>
    desktop.getByRole('heading', { name, exact: true }).waitFor();
  const signIn = async (role) => {
    await desktop.locator(`[data-demo=${role}]`).click();
    await desktop.getByRole('button', { name: 'Войти →' }).click();
  };
  async function checkSearchTyping(page, field, results, emptyText) {
    await field.pressSequentially('Дюа', { delay: 40 });
    assert.equal(await field.inputValue(), 'Дюа');
    await results.getByText(emptyText, { exact: true }).waitFor();
    assert.ok(
      await field.evaluate((input) => document.activeElement === input),
    );
    await field.press('ArrowLeft');
    await page.keyboard.insertText('н');
    assert.equal(await field.inputValue(), 'Дюна');
    assert.equal(await field.evaluate((input) => input.selectionStart), 3);
    await results
      .getByRole('link', { name: 'Дюна', exact: true })
      .last()
      .waitFor();
    assert.equal(await field.evaluate((input) => input.selectionStart), 3);
  }
  await desktop.goto(origin + '/index.html');
  await desktop.locator('.hero h1').waitFor({ timeout: 3000 });
  await visit('/books/?from=link');
  await heading('Каталог книг');
  await checkSearchTyping(
    desktop,
    desktop.getByRole('searchbox'),
    desktop.locator('#catalog-results'),
    'По вашему запросу ничего не найдено',
  );
  await visit('/books/qr/LUMEN-001');
  await heading('Маленький принц');
  await desktop
    .getByRole('link', { name: 'Войдите, чтобы читать онлайн' })
    .click();
  await signIn('student');
  await heading('Онлайн-чтение');
  const pdf = await desktop.locator('.pdf-frame').getAttribute('src');
  assert.match(
    (await desktop.request.get(new URL(pdf, origin).href)).headers()[
      'content-type'
    ],
    /application\/pdf/,
  );
  await visit('/profile/');
  await heading('Книги на руках');
  await desktop.getByRole('button', { name: 'Сменить пароль' }).click();
  await desktop.getByLabel('Текущий пароль').fill('lumen');
  await desktop.getByLabel('Новый пароль', { exact: true }).fill('test123');
  await desktop.getByLabel('Повторите новый пароль').fill('test123');
  await desktop.getByRole('button', { name: 'Сохранить' }).click();
  await desktop.getByRole('dialog').waitFor({ state: 'hidden' });
  await visit('/admin/books');
  await heading('Нет доступа');
  await desktop.getByRole('button', { name: 'Выйти', exact: true }).click();
  await visit('/admin/books');
  await heading('Вход в Lumen');
  await signIn('admin');
  await heading('Все книги');
  await screenshot(desktop, 'desktop-admin');
  const adminSearch = desktop.locator('#admin-search');
  await checkSearchTyping(
    desktop,
    adminSearch,
    desktop.locator('#admin-results'),
    'Ничего не найдено',
  );
  await adminSearch.fill('');
  await desktop
    .locator('#admin-results')
    .getByRole('link', { name: 'Маленький принц' })
    .waitFor();
  await desktop
    .getByRole('button', { name: 'QR', exact: true })
    .first()
    .click();
  await desktop.getByRole('link', { name: 'Скачать PNG' }).waitFor();
  const qrUrl = new URL(
    await desktop
      .getByRole('link', { name: 'Страница книги' })
      .getAttribute('href'),
  );
  assert.equal(qrUrl.pathname, previewBase);
  assert.match(qrUrl.hash, /^#\/books\/qr\/LUMEN-\d+$/);
  const guest = await browser.newPage();
  await guest.goto(qrUrl.href);
  await guest
    .getByRole('link', { name: 'Войдите, чтобы читать онлайн' })
    .waitFor();
  await guest.close();
  await desktop.getByRole('button', { name: 'Закрыть' }).click();
  await desktop.getByRole('link', { name: 'Категории', exact: true }).click();
  await desktop.getByRole('button', { name: '+ Добавить категорию' }).click();
  await desktop.getByLabel('Название').fill('Астрономия');
  await desktop.getByRole('button', { name: 'Сохранить' }).click();
  await desktop.getByText('Астрономия', { exact: true }).waitFor();
  await desktop.getByRole('link', { name: 'Книги', exact: true }).click();
  await desktop.getByRole('button', { name: '+ Добавить книгу' }).click();
  await desktop.getByLabel('Название').fill('Тестовая книга');
  await desktop.getByLabel('Автор', { exact: true }).fill('Тестовый автор');
  await desktop
    .getByRole('dialog')
    .getByLabel('Категория')
    .selectOption('Астрономия');
  await desktop.getByLabel('Описание').fill('Описание для теста библиотеки.');
  await desktop.getByLabel('Книга в PDF').setInputFiles('public/demo.pdf');
  await desktop.getByRole('button', { name: 'Сохранить' }).click();
  await desktop.getByRole('link', { name: 'Тестовая книга' }).waitFor();
  await desktop.getByRole('link', { name: 'Выдача и возврат' }).click();
  await desktop.getByRole('button', { name: '+ Оформить выдачу' }).click();
  await desktop.getByRole('dialog').locator('[name=userId]').selectOption('3');
  await desktop
    .getByRole('dialog')
    .locator('[name=bookId]')
    .selectOption({ label: 'Тестовая книга (1)' });
  await desktop.getByRole('button', { name: 'Выдать', exact: true }).click();
  const loan = desktop
    .locator('.admin-loan')
    .filter({ hasText: 'Тестовая книга' });
  await loan.getByRole('button', { name: 'Принять возврат' }).click();
  await desktop.getByRole('button', { name: 'Подтвердить' }).click();
  await loan.waitFor({ state: 'hidden' });
  await desktop.getByRole('button', { name: 'Штраф оплачен' }).click();
  await desktop.getByRole('button', { name: 'Подтвердить' }).click();
  await desktop.getByText('Должников нет', { exact: true }).waitFor();
  const fileCount = () =>
    desktop.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const dbRequest = indexedDB.open('lumen-demo-files', 1);
          dbRequest.onerror = () => reject(dbRequest.error);
          dbRequest.onsuccess = () => {
            const db = dbRequest.result;
            const count = db.transaction('files').objectStore('files').count();
            count.onsuccess = () => {
              db.close();
              resolve(count.result);
            };
            count.onerror = () => {
              db.close();
              reject(count.error);
            };
          };
        }),
    );
  await visit('/admin/books');
  const uploaded = desktop
    .getByRole('row')
    .filter({ hasText: 'Тестовая книга' });
  const bookPath = (
    await uploaded.getByRole('link').getAttribute('href')
  ).slice(1);
  assert.equal(await fileCount(), 1);
  await uploaded.getByRole('button', { name: 'Править' }).click();
  await desktop.getByLabel('Книга в PDF').setInputFiles('public/demo.pdf');
  await desktop.getByRole('button', { name: 'Сохранить' }).click();
  await desktop.getByRole('dialog').waitFor({ state: 'hidden' });
  assert.equal(await fileCount(), 1, 'Replaced PDFs should not occupy storage');
  await desktop.getByRole('button', { name: 'Выйти', exact: true }).click();
  await visit('/login');
  await desktop.getByLabel('Email').fill('student@lumen.ru');
  await desktop.getByLabel('Пароль', { exact: true }).fill('test123');
  await desktop.getByRole('button', { name: 'Войти →' }).click();
  await heading('Книги на руках');
  await visit(bookPath + '/read');
  await desktop.reload();
  const frame = desktop.locator('.pdf-frame');
  await frame.waitFor();
  const loadedPdf = await desktop.evaluate(
    async (url) => (await (await fetch(url)).text()).slice(0, 5),
    await frame.getAttribute('src'),
  );
  assert.equal(loadedPdf, '%PDF-');
  await desktop.getByRole('button', { name: 'Выйти', exact: true }).click();
  await visit('/login');
  await signIn('admin');
  await heading('Все книги');
  await uploaded.getByRole('button', { name: 'Удалить' }).click();
  await desktop.getByRole('button', { name: 'Подтвердить' }).click();
  await uploaded.waitFor({ state: 'hidden' });
  assert.equal(
    await fileCount(),
    0,
    'Deleting a book should free the uploaded PDF',
  );
  await visit('/does-not-exist');
  await heading('Страница не найдена');
  assert.deepEqual(errors, []);

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await mobile.goto(origin + '/');
  await mobile.getByRole('button', { name: 'Меню' }).click();
  await mobile
    .locator('#mobile-nav')
    .getByRole('link', { name: 'Каталог' })
    .click();
  await mobile.getByRole('button', { name: 'Далее' }).click();
  await mobile.getByText('2 / 2', { exact: true }).waitFor();
  await mobile.getByRole('searchbox').fill('Дюна');
  await mobile.getByRole('heading', { name: 'Дюна', exact: true }).waitFor();
  assert.equal(await mobile.locator('.book-card-ui').count(), 1);
  assert.ok(
    await mobile.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  );
  await mobile.getByRole('searchbox').blur();
  await mobile.evaluate(() => window.scrollTo(0, 0));
  await screenshot(mobile, 'mobile-catalog');
  console.log('Desktop and 390 px mobile smoke tests passed');
} finally {
  await browser?.close();
  server.kill();
}
