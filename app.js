(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const clamp = value => Math.min(1, Math.max(0, value));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const isArabic = () => root.lang === 'ar';
  const pick = pair => pair[isArabic() ? 1 : 0];

  $('#year').textContent = String(new Date().getFullYear());

  /* Navigation */
  const header = $('.site-header');
  const menu = $('.menu-toggle');
  const mobileNav = $('.mobile-navigation');

  function setMenu(open, returnFocus = false) {
    mobileNav.hidden = !open;
    menu.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-is-open', open);
    root.classList.toggle('dialog-open', open);
    schedule();
    if (returnFocus) menu.focus();
  }
  menu.addEventListener('click', () => setMenu(mobileNav.hidden));
  $$('a', mobileNav).forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !mobileNav.hidden) setMenu(false, true);
  });
  header.addEventListener('focusout', event => {
    if (!mobileNav.hidden && event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });
  matchMedia('(min-width: 1081px)').addEventListener('change', event => {
    if (event.matches && !mobileNav.hidden) setMenu(false);
  });

  /* Theme */
  const themeToggle = $('.theme-toggle');
  function applyTheme(dark) {
    if (dark) root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    themeToggle.setAttribute('aria-pressed', String(dark));
    $('meta[name="theme-color"]').content = dark ? '#0b0c10' : '#f6f7f8';
  }
  applyTheme(root.dataset.theme === 'dark');
  themeToggle.addEventListener('click', () => {
    const dark = root.dataset.theme !== 'dark';
    try { localStorage.setItem('em-theme', dark ? 'dark' : 'light'); } catch { /* private mode */ }
    applyTheme(dark);
  });

  /* Statement: words come into focus with the scroll. Split again after a language change. */
  const statement = $('.statement');
  let words = [];
  function splitStatement() {
    if (!statement || reducedMotion.matches) return;
    $$('.w', statement).forEach(part => {
      const text = part.textContent.trim().split(/\s+/);
      part.replaceChildren(...text.flatMap((word, index) => {
        const span = document.createElement('span');
        span.className = 'word';
        span.textContent = word;
        return index ? [' ', span] : [span];
      }));
    });
    words = $$('.word, .pill', statement);
  }
  splitStatement();
  document.addEventListener('em:language', () => { splitStatement(); schedule(); });

  /* Process: four steps driven by the scroll position */
  const process = $('.focus-process');
  const steps = $$('.process-list li');
  let activeStep = -1;
  function setStep(index) {
    if (index === activeStep) return;
    activeStep = index;
    process.dataset.step = String(index);
    process.style.setProperty('--bar', String((index + 1) / steps.length));
    $('#process-count').textContent = String(index + 1);
    steps.forEach((step, i) => {
      step.classList.toggle('is-active', i === index);
      $('button', step).setAttribute('aria-expanded', String(i === index));
    });
    $$('.process-checks li').forEach((item, i) => {
      item.classList.toggle('is-done', i <= index);
      item.classList.toggle('is-now', i === index);
    });
  }
  $$('[data-goto]').forEach(button => button.addEventListener('click', () => {
    const range = process.offsetHeight - innerHeight;
    const index = Number(button.dataset.goto);
    if (range < 200) return setStep(index);
    scrollTo({ top: process.offsetTop + range * ((index + 0.5) / steps.length), behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  }));

  const heroFrame = $('.hero-frame');
  let queued = false;
  function paint() {
    queued = false;
    header.classList.toggle('is-scrolled', scrollY > 24);
    header.classList.toggle('over-dark', !!heroFrame && mobileNav.hidden && heroFrame.getBoundingClientRect().bottom > 60);
    if (words.length && !reducedMotion.matches) {
      const box = statement.getBoundingClientRect();
      if (box.top < innerHeight && box.bottom > -200) {
        const progress = clamp((innerHeight * 0.92 - box.top) / (innerHeight * 0.42 + box.height * 0.5));
        words.forEach((word, index) => {
          const focus = clamp(progress * (words.length + 5) / 5 - index / 5);
          word.style.filter = focus === 1 ? '' : 'blur(' + ((1 - focus) * 12).toFixed(1) + 'px)';
          word.style.opacity = focus === 1 ? '' : (0.12 + focus * 0.88).toFixed(2);
        });
      }
    }
    if (process) {
      const range = process.offsetHeight - innerHeight;
      if (range >= 200) {
        const progress = clamp(-process.getBoundingClientRect().top / range);
        setStep(Math.min(steps.length - 1, Math.floor(progress * steps.length)));
        process.style.setProperty('--type', reducedMotion.matches ? '1' : clamp(progress * steps.length * 1.4 + 0.15).toFixed(3));
      } else if (activeStep < 0) setStep(0);
    }
  }
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(paint); } }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
  reducedMotion.addEventListener('change', () => {
    words.forEach(word => { word.style.filter = ''; word.style.opacity = ''; });
    schedule();
  });
  paint();

  /* Reveals run once and are never applied without IntersectionObserver. */
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    [['.tiles li', 4], ['.deck-facts > *', 2], ['.trio-media', 3], ['.bento > div', 3], ['.plan', 3], ['.faq details', 1], ['.steps li', 4], ['.panel', 1]].forEach(([selector, columns]) => {
      $$(selector).forEach((element, index) => {
        element.classList.add('rise');
        element.style.setProperty('--wait', (index % columns) * 0.09 + 's');
      });
    });
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }), { threshold: 0.08 });
    $$('.focus, .rise').forEach(element => observer.observe(element));
    root.classList.add('motion');
  }

  /* Current section in the navigation */
  const navLinks = $$('.desktop-nav a[href^="#"]');
  if (navLinks.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      const link = navLinks.find(item => item.hash === '#' + entry.target.id);
      link.classList.toggle('is-current', entry.isIntersecting);
      if (entry.isIntersecting) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }), { rootMargin: '-45% 0px -54% 0px' });
    navLinks.forEach(link => { const section = $(link.hash); if (section) observer.observe(section); });
  }

  /* Deck of published websites */
  const deck = $('#deck');
  if (deck) {
    const cards = $$('.deck-card', deck);
    let front = 0;
    const layout = () => {
      cards.forEach((card, index) => {
        const position = (index - front + cards.length) % cards.length;
        card.dataset.pos = String(position);
        card.style.setProperty('--i', String(position));
        card.style.transform = '';
        card.toggleAttribute('inert', position > 0);
      });
      const { key, url, name } = cards[front].dataset;
      $('#deck-open').href = url;
      const details = $('#deck-details');
      details.href = '#project-' + key;
      details.dataset.project = key;
      return name;
    };
    const move = direction => {
      front = (front + direction + cards.length) % cards.length;
      $('#deck-status').textContent = layout();
    };
    $('#deck-prev').addEventListener('click', () => move(-1));
    $('#deck-next').addEventListener('click', () => move(1));
    let start = null;
    deck.addEventListener('pointerdown', event => {
      if (event.button) return;
      start = event.clientX;
      deck.setPointerCapture(event.pointerId);
      deck.classList.add('is-dragging');
    });
    deck.addEventListener('pointermove', event => {
      if (start === null) return;
      const x = event.clientX - start;
      cards[front].style.transform = 'translateX(' + x + 'px) rotate(' + (x / 30 - 4) + 'deg)';
    });
    const release = event => {
      if (start === null) return;
      const x = event.clientX - start;
      start = null;
      deck.classList.remove('is-dragging');
      if (event.type === 'pointerup' && Math.abs(x) > 70) move((x < 0 ? 1 : -1) * (root.dir === 'rtl' ? -1 : 1));
      else {
        layout();
        if (event.type === 'pointerup' && Math.abs(x) < 6) $('#deck-details').click();
      }
    };
    deck.addEventListener('pointerup', release);
    deck.addEventListener('pointercancel', release);
    layout();
  }

  /* Designs rail and filters */
  const rail = $('#design-grid');
  if (rail) {
    const previous = $('#rail-prev');
    const next = $('#rail-next');
    const update = () => {
      const position = Math.abs(rail.scrollLeft);
      const end = rail.scrollWidth - rail.clientWidth;
      previous.disabled = position < 4;
      next.disabled = position > end - 4;
      rail.classList.toggle('at-end', position > end - 4);
    };
    const slide = direction => {
      const card = $('li:not([hidden])', rail);
      const count = Math.max(1, Math.floor(rail.clientWidth / card.offsetWidth));
      rail.scrollBy({ left: direction * count * (card.offsetWidth + 12) * (root.dir === 'rtl' ? -1 : 1), behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    };
    previous.addEventListener('click', () => slide(-1));
    next.addEventListener('click', () => slide(1));
    rail.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update, { passive: true });
    document.addEventListener('em:language', () => { rail.scrollLeft = 0; update(); });
    $$('[data-filter]').forEach(button => button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      $$('[data-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      $$('li', rail).forEach(item => { item.hidden = filter !== 'all' && item.dataset.category !== filter; });
      rail.scrollLeft = 0;
      update();
      const count = $$('li:not([hidden])', rail).length;
      $('#filter-status').textContent = isArabic() ? 'عدد التصاميم المعروضة: ' + count : 'Designs shown: ' + count;
    }));
    update();
  }

  /* Projects: [English, Arabic] */
  const conceptFacts = (scope, medium) => [[['Scope', 'نطاق التصميم'], scope], [['Designed for', 'مصمَّم لـ'], medium], [['Status', 'الحالة'], ['Studio concept, available to adapt', 'تصميم أولي من الاستوديو، قابل للتكييف']]];
  const studyFacts = scope => [[['Scope', 'نطاق التصميم'], scope], [['Status', 'الحالة'], ['Independent visual study, not client work', 'دراسة بصرية مستقلة، وليست عملًا لعميل']]];
  const projects = {
    vertex: {
      title: 'Vertex Estates', image: 'live-vertex', url: 'https://vertex-elite.lovable.app/', type: ['Real estate website', 'موقع عقاري'],
      text: ['A property website where listings, architectural details and prices sit together, so a visitor can go from browsing to an inquiry without searching for information.', 'موقع عقاري يجمع العروض والتفاصيل المعمارية والأسعار في مكان واحد، فينتقل الزائر من التصفح إلى الاستفسار دون أن يبحث عن المعلومة.'],
      facts: [[['The need', 'المطلوب'], ['Help visitors compare luxury properties and ask about one.', 'مساعدة الزائر على مقارنة العقارات الفاخرة والاستفسار عنها.']], [['Our work', 'عملنا'], ['Website design, responsive layout and development', 'تصميم الموقع وتجاوبه مع الشاشات وبرمجته']], [['Built with', 'أدوات البناء'], ['Lovable, responsive web interface', 'Lovable وواجهة ويب متجاوبة']]]
    },
    chronos: {
      title: 'Chronos Elite', image: 'live-chronos', url: 'https://chronos-elite.lovable.app/', type: ['Watch store', 'متجر ساعات'],
      text: ['A storefront for a premium watch collection. Curated groups, visible prices and simple selection controls keep the visitor focused on the pieces.', 'واجهة متجر لمجموعة ساعات فاخرة. المجموعات المنتقاة والأسعار الظاهرة وأدوات الاختيار البسيطة تُبقي تركيز الزائر على القطع.'],
      facts: [[['The need', 'المطلوب'], ['Let visitors explore and compare watches comfortably.', 'أن يستكشف الزائر الساعات ويقارنها براحة.']], [['Our work', 'عملنا'], ['Storefront design and development', 'تصميم واجهة المتجر وبرمجتها']], [['Built with', 'أدوات البناء'], ['Lovable, responsive storefront interface', 'Lovable وواجهة متجر متجاوبة']]]
    },
    elegance: {
      title: 'Effortless Elegance', image: 'live-elegance-ring', url: 'https://effortless-elegance-original.vercel.app/', type: ['3D jewelry studio', 'استوديو مجوهرات ثلاثي الأبعاد'],
      text: ['A short film that follows the scroll leads into a 3D ring studio. Clients save a design, request the piece or plan a proposal.', 'فيلم قصير يتحرك مع التمرير ويقود إلى استوديو خواتم ثلاثي الأبعاد. يحفظ العميل تصميمه أو يطلب القطعة أو يخطط لعرض الزواج.'],
      facts: [[['The need', 'المطلوب'], ['Let clients explore a ring before speaking with a jeweler.', 'أن يستكشف العميل الخاتم قبل التحدث مع الصائغ.']], [['Our work', 'عملنا'], ['Interaction design, 3D configuration and order management', 'تصميم التفاعل والتخصيص ثلاثي الأبعاد وإدارة الطلبات']], [['Built with', 'أدوات البناء'], ['Three.js, Vercel, Vercel Blob', 'Three.js وVercel وVercel Blob']]]
    },
    forma: { title: 'Forma', image: 'forma-commerce', type: ['Online store', 'متجر إلكتروني'], text: ['A fashion store with generous space, strong contrast and a short path from discovering a piece to its product page.', 'متجر أزياء بمساحات واسعة وتباين قوي، وطريق قصير من اكتشاف القطعة إلى صفحة المنتج.'], facts: conceptFacts(['Art direction, brand, online store', 'الإخراج الفني والهوية والمتجر الإلكتروني'], ['Desktop and tablet', 'الحاسوب والجهاز اللوحي']) },
    planora: { title: 'Planora', image: 'planora-mobile', type: ['Planning app', 'تطبيق تنظيم وقت'], text: ['A planning app with a clear weekly calendar, a daily view and a focus timer, designed to make a busy day easier to manage.', 'تطبيق لتنظيم الوقت بتقويم أسبوعي واضح وعرض يومي ومؤقّت للتركيز، صُمّم ليسهّل إدارة اليوم المزدحم.'], facts: conceptFacts(['Product thinking, mobile design, UI/UX', 'فكرة المنتج وتصميم التطبيق وواجهاته'], ['Mobile', 'الهاتف']) },
    meridian: { title: 'Meridian', image: 'meridian-platform', type: ['Logistics platform', 'منصة شحن وخدمات لوجستية'], text: ['A platform for international shipping. Shipment tracking, a route map and the most used services are visible from the first screen.', 'منصة للشحن الدولي. تتبّع الشحنات وخريطة المسارات والخدمات الأكثر استخدامًا ظاهرة من الشاشة الأولى.'], facts: conceptFacts(['Product direction, platform design, UI/UX', 'توجيه المنتج وتصميم المنصة وواجهاتها'], ['Desktop and tablet', 'الحاسوب والجهاز اللوحي']) },
    serein: { title: 'Serein', image: 'serein-hospitality', type: ['Hotel website', 'موقع فندقي'], text: ['A website for a coastal hotel. Warm photography leads the page, and the booking bar stays close at hand on desktop and phone.', 'موقع لفندق ساحلي. تتقدّم الصور الدافئة الصفحة، ويبقى شريط الحجز قريبًا على الحاسوب والهاتف.'], facts: conceptFacts(['Hospitality website, responsive design', 'موقع ضيافة وتصميم متجاوب'], ['Desktop and mobile', 'الحاسوب والهاتف']) },
    atlas: { title: 'Atlas', image: 'atlas-platform', type: ['Finance dashboard', 'لوحة بيانات مالية'], text: ['A dashboard that gathers portfolio value, allocation and performance on one screen, in a light and a dark version.', 'لوحة تجمع قيمة المحفظة وتوزيعها وأداءها في شاشة واحدة، بنسختين فاتحة وداكنة.'], facts: conceptFacts(['Product direction, dashboard, UI/UX', 'توجيه المنتج ولوحة البيانات وواجهاتها'], ['Desktop', 'الحاسوب']) },
    aurea: { title: 'Aurea', image: 'aurea-studio', type: ['Architecture website', 'موقع مكتب معماري'], text: ['A website for an architecture office. Large photographs, calm type and a simple project index let the buildings speak.', 'موقع لمكتب معماري. صور كبيرة وخطوط هادئة وفهرس بسيط للمشاريع تترك المباني تتحدث.'], facts: conceptFacts(['Art direction, web design, visual identity', 'الإخراج الفني وتصميم الموقع والهوية البصرية'], ['Desktop', 'الحاسوب']) },
    solana: { title: 'SolanaTap', image: 'solana-hd', type: ['Payments app study', 'دراسة لتطبيق مدفوعات'], text: ['A study of a mobile wallet screen that puts the balance and one main action first.', 'دراسة لشاشة محفظة على الهاتف تضع الرصيد وإجراءً رئيسيًا واحدًا في المقدمة.'], facts: studyFacts(['Mobile direction, interface design', 'توجيه التطبيق وتصميم الواجهة']) },
    quantum: { title: 'QuantumYield', image: 'quantum-hd', type: ['Finance website study', 'دراسة لموقع مالي'], text: ['A study of a finance homepage in deep blue, built around a single chart and a single message.', 'دراسة لصفحة رئيسية مالية بالأزرق الداكن، مبنية حول رسم بياني واحد ورسالة واحدة.'], facts: studyFacts(['Web direction, visual design', 'توجيه الموقع والتصميم البصري']) },
    cryptomus: { title: 'Cryptomus', image: 'cryptomus-hd', type: ['Visual study', 'دراسة بصرية'], text: ['An art direction study that combines polished metal forms with a dark blue digital setting.', 'دراسة في الإخراج الفني تجمع أشكالًا معدنية مصقولة مع بيئة رقمية زرقاء داكنة.'], facts: studyFacts(['Art direction, 3D visual', 'الإخراج الفني وتصميم ثلاثي الأبعاد']) },
    x2664: { title: 'x2664', image: 'x2664-hd', type: ['Brand study', 'دراسة هوية'], text: ['A brand study built on teal light and translucent screens for a trading environment.', 'دراسة هوية تعتمد على الإضاءة الفيروزية والشاشات شبه الشفافة لبيئة تداول.'], facts: studyFacts(['Brand direction, visual identity', 'توجيه العلامة والهوية البصرية']) }
  };

  /* Dialogs */
  const projectDialog = $('#project-dialog');
  const inquiryDialog = $('#inquiry-dialog');
  let lastTrigger = null;
  let currentProject = '';
  let pushedProject = false;

  function openDialog(dialog, trigger) {
    if (!mobileNav.hidden) setMenu(false);
    if (trigger) lastTrigger = trigger;
    if (!dialog.open) dialog.showModal();
    root.classList.add('dialog-open');
  }
  $$('.dialog-close').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
  $$('dialog').forEach(dialog => {
    let pressedOutside = false;
    const outside = event => {
      const box = dialog.getBoundingClientRect();
      return event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
    };
    dialog.addEventListener('pointerdown', event => { pressedOutside = outside(event); });
    dialog.addEventListener('click', event => { if (pressedOutside && outside(event)) dialog.close(); });
    dialog.addEventListener('close', () => {
      if (document.querySelector('dialog[open]')) return;
      root.classList.remove('dialog-open');
      lastTrigger?.focus({ preventScroll: true });
    });
  });

  function renderProject(key) {
    const project = projects[key];
    currentProject = key;
    $('#project-title').textContent = project.title;
    $('#project-type').textContent = pick(project.type);
    $('#project-description').textContent = pick(project.text);
    const image = $('#project-image');
    image.src = '/assets/' + project.image + '.webp';
    image.alt = project.title;
    image.parentElement.classList.toggle('is-live', !!project.url);
    const visit = $('#project-visit');
    visit.hidden = !project.url;
    if (project.url) visit.href = project.url;
    $('#project-request').classList.toggle('button-quiet', !!project.url);
    $('#project-facts').replaceChildren(...project.facts.map(([label, value]) => {
      const row = document.createElement('div');
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = pick(label);
      detail.textContent = pick(value);
      row.append(term, detail);
      return row;
    }));
  }

  if (projectDialog) {
    const keyFromHash = () => {
      const key = location.hash.startsWith('#project-') ? location.hash.slice(9) : '';
      return Object.hasOwn(projects, key) ? key : '';
    };
    const cleanUrl = () => history.replaceState(null, '', location.pathname + location.search);

    document.addEventListener('click', event => {
      const link = event.target instanceof Element ? event.target.closest('a[data-project]') : null;
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
      event.preventDefault();
      history.pushState(null, '', '#project-' + link.dataset.project);
      pushedProject = true;
      renderProject(link.dataset.project);
      openDialog(projectDialog, link);
      projectDialog.scrollTop = 0;
    });
    addEventListener('popstate', () => {
      const key = keyFromHash();
      if (key) {
        pushedProject = false;
        renderProject(key);
        openDialog(projectDialog);
      } else if (projectDialog.open) {
        pushedProject = false;
        projectDialog.close();
      }
    });
    projectDialog.addEventListener('close', () => {
      if (!keyFromHash()) return;
      if (pushedProject) { pushedProject = false; history.back(); }
      else cleanUrl();
    });
    const step = direction => {
      const live = !!projects[currentProject].url;
      const keys = Object.keys(projects).filter(key => !!projects[key].url === live);
      const key = keys[(keys.indexOf(currentProject) + direction + keys.length) % keys.length];
      history.replaceState(null, '', '#project-' + key);
      renderProject(key);
      projectDialog.scrollTop = 0;
      $('#project-title').focus({ preventScroll: true });
    };
    $('#project-prev').addEventListener('click', () => step(-1));
    $('#project-next').addEventListener('click', () => step(1));
    $('#project-request').addEventListener('click', () => {
      const project = projects[currentProject];
      const trigger = lastTrigger;
      if (pushedProject) pushedProject = false;
      cleanUrl();
      openInquiry(trigger, '', isArabic() ? 'أريد عملًا مشابهًا لـ ' + project.title + '.\n' : 'I would like something similar to ' + project.title + '.\n');
      projectDialog.close();
    });
    document.addEventListener('em:language', () => { if (currentProject) renderProject(currentProject); });
    if (keyFromHash()) { renderProject(keyFromHash()); openDialog(projectDialog); }
  }

  /* Inquiry form */
  const form = $('#inquiry');
  const status = $('#form-status');
  const fields = ['name', 'email', 'message'].map(name => form.elements.namedItem(name));
  let suggestedMessage = '';
  let pendingInquiry = null;

  function openInquiry(trigger, service, message = '') {
    const wanted = service || $('main').dataset.pageService;
    if (wanted) form.elements.namedItem('service').value = wanted;
    const field = form.elements.namedItem('message');
    if (message && (!field.value.trim() || field.value === suggestedMessage)) {
      field.value = message;
      suggestedMessage = message;
    }
    openDialog(inquiryDialog, trigger);
    form.elements.namedItem('name').focus();
  }
  $$('.contact-trigger').forEach(button => button.addEventListener('click', () => openInquiry(button, button.dataset.inquiryService)));

  function validate(field) {
    const value = field.value.trim();
    let message = '';
    if (!value) {
      message = pick({
        name: ['Enter your name.', 'أدخل اسمك.'],
        email: ['Enter an email address we can reply to.', 'أدخل بريدًا إلكترونيًا نرد عليه.'],
        message: ['Describe what you want to build or improve.', 'اكتب ما تريد بناءه أو تحسينه.']
      }[field.name]);
    } else if (field.name === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      message = pick(['Enter a valid email, such as name@example.com.', 'أدخل بريدًا صحيحًا، مثل name@example.com.']);
    }
    $('#e-' + field.name).textContent = message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    return !message;
  }
  form.noValidate = true;
  fields.forEach(field => {
    field.addEventListener('blur', () => { if (field.value.trim()) validate(field); });
    field.addEventListener('input', () => { if (field.hasAttribute('aria-invalid')) validate(field); });
  });
  document.addEventListener('em:language', () => {
    status.textContent = '';
    fields.forEach(field => { if (field.hasAttribute('aria-invalid')) validate(field); });
  });

  const notification = $('#inquiry-notification');
  $('.notification-dismiss').addEventListener('click', () => {
    notification.hidden = true;
    lastTrigger?.focus({ preventScroll: true });
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const invalid = fields.filter(field => !validate(field));
    if (invalid.length) return invalid[0].focus();
    const button = $('button[type="submit"]', form);
    if (button.disabled) return;
    const data = Object.fromEntries(new FormData(form));
    for (const name of ['name', 'email', 'message']) data[name] = data[name].trim();
    const fingerprint = JSON.stringify(data);
    if (pendingInquiry?.fingerprint !== fingerprint) pendingInquiry = { fingerprint, id: crypto.randomUUID() };
    button.disabled = true;
    form.setAttribute('aria-busy', 'true');
    status.textContent = pick(['Sending your request. This can take up to a minute.', 'جارٍ إرسال طلبك. قد يستغرق ذلك دقيقة.']);
    try {
      const response = await fetch('https://em-studios-inquiries.onrender.com/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': pendingInquiry.id },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(90000)
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(response.status === 503 ? 'configuration' : response.status === 429 ? 'limit' : 'delivery');
      status.textContent = '';
      form.reset();
      pendingInquiry = null;
      inquiryDialog.close();
      $('#inquiry-notification-message').textContent = pick(['Your request was sent. We will reply to your email.', 'أُرسل طلبك. سنرد على بريدك الإلكتروني.']);
      notification.hidden = false;
    } catch (error) {
      const messages = {
        configuration: ['Sending is unavailable right now. Your text is still here. You can email contact@emstudios.tech directly.', 'الإرسال غير متاح الآن. نصّك محفوظ هنا، ويمكنك مراسلتنا مباشرة على contact@emstudios.tech'],
        limit: ['Too many attempts. Wait 15 minutes, or email contact@emstudios.tech. Your text is still here.', 'محاولات كثيرة. انتظر 15 دقيقة أو راسلنا على contact@emstudios.tech. نصّك محفوظ هنا.'],
        delivery: ['We could not confirm that your request was sent. Your text is still here. Try again, or email contact@emstudios.tech.', 'لم نتمكن من تأكيد الإرسال. نصّك محفوظ هنا. حاول مجددًا أو راسلنا على contact@emstudios.tech']
      };
      status.textContent = pick(messages[error.message] || messages.delivery);
    } finally {
      button.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });
})();
