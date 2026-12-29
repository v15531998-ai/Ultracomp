// Проверка «Я не робот».
// Браузер решает небольшую вычислительную задачу, сервер проверяет ответ.
window.humanCheck = (() => {
  const box = document.querySelector('.human');
  const input = document.querySelector('#human');
  const state = box.querySelector('.human__state');
  let challenge = null;
  let solution = null;
  let run = 0;

  async function load() {
    if (window.ULTRACOMP_PREVIEW) return { salt: String(Math.random()), bits: 15 };
    const response = await fetch('/api/lead', { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(response.status);
    return response.json();
  }

  // Задачу получаем заранее, как только человек начал заполнять форму
  const prepare = () => {
    if (!challenge) {
      challenge = load();
      challenge.catch(() => { challenge = null; });
    }
    return challenge;
  };

  async function solve({ salt, bits }, id) {
    if (!window.crypto?.subtle) {
      if (!window.ULTRACOMP_PREVIEW) throw new Error('no crypto');
      await new Promise((resolve) => setTimeout(resolve, 900));
      return 0;
    }
    const encoder = new TextEncoder();
    for (let start = 0; start < 5_000_000 && id === run; start += 500) {
      const hashes = await Promise.all(Array.from({ length: 500 }, (_, i) =>
        crypto.subtle.digest('SHA-256', encoder.encode(`${salt}.${start + i}`))));
      const found = hashes.findIndex((buffer) =>
        new DataView(buffer).getUint32(0) >>> (32 - bits) === 0);
      if (found !== -1) return start + found;
    }
    throw new Error('not solved');
  }

  function setState(name, text) {
    box.dataset.state = name;
    state.textContent = text;
  }

  function reset() {
    run += 1;
    challenge = null;
    solution = null;
    input.checked = false;
    input.disabled = false;
    setState('idle', '');
  }

  input.closest('form').addEventListener('focusin', () => { prepare().catch(() => {}); }, { once: true });

  input.addEventListener('change', async () => {
    if (!input.checked) { reset(); return; }
    const id = ++run;
    input.disabled = true;
    setState('busy', 'Проверяем…');
    try {
      const task = await prepare();
      const answer = await solve(task, id);
      if (id !== run) return;
      solution = { ...task, answer };
      input.disabled = false;
      setState('done', 'Проверка пройдена');
      document.querySelector('#human-error').textContent = '';
      input.removeAttribute('aria-invalid');
    } catch {
      if (id !== run) return;
      reset();
      setState('idle', 'Не удалось проверить. Попробуйте ещё раз или напишите в Telegram.');
    }
  });

  return { get: () => solution, reset };
})();
