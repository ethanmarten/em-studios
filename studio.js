/* Language switching. English lives in the markup; Arabic lives beside it in data-ar attributes. */
(() => {
  'use strict';
  const root = document.documentElement;
  const storage = {
    get() { try { return localStorage.getItem('em-language'); } catch { return null; } },
    set(value) { try { localStorage.setItem('em-language', value); } catch { /* private mode */ } }
  };
  const attributes = { arLabel: 'aria-label', arAlt: 'alt', arContent: 'content' };
  const english = new WeakMap();

  function apply(language) {
    const ar = language === 'ar';
    document.querySelectorAll('[data-ar]').forEach(element => {
      if (!english.has(element)) english.set(element, element.textContent);
      element.textContent = ar ? element.dataset.ar : english.get(element);
    });
    for (const [key, attribute] of Object.entries(attributes)) {
      const name = 'data-' + key.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
      document.querySelectorAll('[' + name + ']').forEach(element => {
        const saved = 'en' + key;
        if (!(saved in element.dataset)) element.dataset[saved] = element.getAttribute(attribute) || '';
        element.setAttribute(attribute, ar ? element.dataset[key] : element.dataset[saved]);
      });
    }
    document.querySelectorAll('.language-toggle').forEach(button => {
      button.textContent = ar ? 'English' : 'العربية';
      button.lang = ar ? 'en' : 'ar';
      button.setAttribute('aria-label', ar ? 'Switch to English' : 'التبديل إلى العربية');
    });
    root.lang = language;
    root.dir = ar ? 'rtl' : 'ltr';
    root.classList.remove('lang-pending');
    document.dispatchEvent(new CustomEvent('em:language', { detail: language }));
  }

  document.querySelectorAll('.language-toggle').forEach(button => button.addEventListener('click', () => {
    const next = root.lang === 'ar' ? 'en' : 'ar';
    storage.set(next);
    apply(next);
  }));

  if (root.lang === 'ar') apply('ar');
  if (!storage.get()) {
    fetch('/api/studio-locale', { signal: AbortSignal.timeout(3000) })
      .then(response => response.ok ? response.json() : null)
      .then(result => {
        const language = result?.language;
        // Never switch under a visitor who has already started reading or chosen a language.
        if (['en', 'ar'].includes(language) && language !== root.lang && !storage.get() && scrollY < 40 && !document.querySelector('dialog[open]')) apply(language);
      })
      .catch(() => {});
  }
})();
