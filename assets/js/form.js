// Проверка и отправка заявки
const CONTACT = 'https://t.me/Ava585689'; // запасной способ связи
const form = document.querySelector('.form');
const statusBox = form.querySelector('.form__status');
const button = form.querySelector('button[type="submit"]');

// Кнопки тарифов сразу выбирают тариф в форме
document.querySelectorAll('[data-plan]').forEach((link) => {
  link.addEventListener('click', () => { form.elements.plan.value = link.dataset.plan; });
});

const rules = {
  name: (el) => el.value.trim() ? '' : 'Напишите, как к вам обращаться',
  telegram: (el) => /^@?[A-Za-z0-9_]{4,32}$/.test(el.value.trim())
    ? '' : 'Укажите ник латиницей, например @username',
  human: () => window.humanCheck.get() ? '' : 'Отметьте «Я не робот» и дождитесь проверки',
  consent: (el) => el.checked ? '' : 'Без согласия мы не можем принять заявку',
};

function validate(field) {
  const element = document.getElementById(field) || form.elements[field];
  const message = rules[field](element);
  document.getElementById(field + '-error').textContent = message;
  element.setAttribute('aria-invalid', String(Boolean(message)));
  return !message;
}

// Ошибка исчезает, как только поле исправили
Object.keys(rules).filter((field) => field !== 'human').forEach((field) => {
  form.elements[field].addEventListener('input', () => {
    if (form.elements[field].getAttribute('aria-invalid') === 'true') validate(field);
  });
});

function showFailure(text) {
  statusBox.textContent = text + ' ';
  const link = document.createElement('a');
  link.href = CONTACT;
  link.textContent = 'Напишите нам в Telegram';
  statusBox.append(link);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  statusBox.textContent = '';
  const invalid = Object.keys(rules).filter((field) => !validate(field));
  if (invalid.length) {
    (document.getElementById(invalid[0]) || form.elements[invalid[0]]).focus();
    return;
  }

  if (window.ULTRACOMP_PREVIEW) {
    statusBox.textContent = 'Это предпросмотр: заявки начнут отправляться после публикации сайта.';
    return;
  }

  const data = Object.fromEntries(new FormData(form));
  data.consent = form.elements.consent.checked;
  data.challenge = window.humanCheck.get();
  button.disabled = true;
  button.textContent = 'Отправляем…';

  try {
    const response = await fetch('/api/lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(12000),
    });
    if (response.status === 429) { showFailure('Слишком много попыток, подождите минуту.'); return; }
    if (response.status === 403) {
      window.humanCheck.reset();
      statusBox.textContent = 'Проверка устарела. Отметьте «Я не робот» ещё раз.';
      return;
    }
    if (!response.ok) throw new Error(response.status);
    const result = await response.json();
    if (!result.ok) throw new Error('rejected');
    form.reset();
    window.humanCheck.reset();
    statusBox.textContent = 'Спасибо! Мы напишем вам в Telegram.';
  } catch {
    showFailure('Не получилось отправить заявку.');
  } finally {
    button.disabled = false;
    button.textContent = 'Отправить заявку';
  }
});
