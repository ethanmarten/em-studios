(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const wideScreen = matchMedia('(min-width: 900px)');
  const header = $('.site-header');
  const menu = $('.menu-toggle');
  const mobileNav = $('.mobile-navigation');
  const deck = $('.work-scroller');
  const scenes = $$('.case-scene');
  const deckButtons = $$('[data-scene]');
  const reelViewport = $('.reel-viewport');
  const reelCards = $$('.reel-card');
  const reelTrack = $('.work-reel');
  const reelPause = $('.reel-pause');
  const moreSection = $('.more-work');
  const orbit = $('.contact-orbit');
  const orbitCards = $$('.orbit-card');
  const orbitToggle = $('.orbit-toggle');
  const contact = $('#contact');
  const cursor = $('.cursor');
  const hero = $('.hero');
  const heroVisual = $('.hero-sculpture');
  const progressBar = $('.reading-progress');
  let deckEnabled = false;
  let activeScene = -1;
  let framePending = false;
  let reelAllCards = [...reelCards];
  let reelFrame = 0;
  let reelLastTime = 0;
  let reelSpan = 0;
  let reelPitch = 0;
  let reelSpeed = 0;
  let reelVisible = false;
  let reelHovered = false;
  let reelFocused = false;
  let reelPaused = false;
  let reelManualUntil = 0;
  let orbitPhase = 0;
  let orbitFrame = 0;
  let orbitLastTime = 0;
  let orbitVisible = false;
  let orbitPaused = false;
  let orbitFocused = false;
  let layout = {};
  let cursorFrame = 0;
  let pointer = { x: innerWidth / 2, y: innerHeight / 2, currentX: innerWidth / 2, currentY: innerHeight / 2 };
  let lastTrigger = null;

  orbit.classList.add('orbit-ready');
  $('#year').textContent = String(new Date().getFullYear());

  function closeMenu(returnFocus = false) {
    mobileNav.hidden = true;
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Open navigation');
    document.body.classList.remove('menu-is-open');
    if (returnFocus) menu.focus();
    schedule();
  }

  menu.addEventListener('click', () => {
    const opening = menu.getAttribute('aria-expanded') !== 'true';
    if (!opening) return closeMenu();
    mobileNav.hidden = false;
    menu.setAttribute('aria-expanded', 'true');
    menu.setAttribute('aria-label', 'Close navigation');
    document.body.classList.add('menu-is-open');
    $('a', mobileNav).focus();
  });

  $$('a', mobileNav).forEach(link => link.addEventListener('click', () => closeMenu()));
  mobileNav.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const links = $$('a', mobileNav);
    if (event.shiftKey && document.activeElement === links[0]) {
      event.preventDefault();
      menu.focus();
    } else if (!event.shiftKey && document.activeElement === links.at(-1)) {
      event.preventDefault();
      menu.focus();
    }
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Tab' && !mobileNav.hidden) {
      event.preventDefault();
      (event.shiftKey ? $$('a', mobileNav).at(-1) : $('a', mobileNav)).focus();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !mobileNav.hidden) closeMenu(true);
  });

  const originalReveals = $$('.reveal');
  let revealObserver;
  function configureReveals() {
    revealObserver?.disconnect();
    if (reducedMotion.matches || !('IntersectionObserver' in window)) {
      document.body.classList.remove('motion-enabled');
      originalReveals.forEach(item => item.classList.add('is-visible'));
      return;
    }
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        entry.target.classList.toggle('is-visible', entry.isIntersecting);
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -25px 0px' });
    originalReveals.forEach(item => revealObserver.observe(item));
    document.body.classList.add('motion-enabled');
  }

  function measure() {
    const top = element => element.getBoundingClientRect().top + scrollY;
    layout = {
      viewport: innerHeight,
      heroHeight: hero.offsetHeight,
      deckTop: top(deck),
      deckHeight: deck.offsetHeight,
      deckTravel: Math.max(1, deck.offsetHeight - innerHeight),
      moreTop: top(moreSection),
      moreHeight: moreSection.offsetHeight,
      contactTop: top(contact),
      contactHeight: contact.offsetHeight,
      orbitWidth: orbit.offsetWidth,
      orbitHeight: orbit.offsetHeight,
      lightSections: $$('.light-section').map(section => ({ top: top(section), bottom: top(section) + section.offsetHeight })),
      navSections: $$('[data-nav]').map(link => {
        const section = document.getElementById(link.dataset.nav);
        return { link, top: top(section), height: section.offsetHeight };
      })
    };
    schedule();
  }

  function pauseAllVideos() {
    scenes.forEach(scene => $('video', scene).pause());
  }

  function playSceneVideo(scene) {
    if (reducedMotion.matches || navigator.connection?.saveData || document.hidden || document.querySelector('dialog[open]')) return;
    const video = $('video', scene);
    if (!video.getAttribute('src')) {
      video.src = video.dataset.src;
      video.load();
    }
    if (video.paused) video.play().catch(() => {});
  }

  function activateScene(index) {
    if (!deckEnabled || index === activeScene) return;
    activeScene = index;
    scenes.forEach((scene, i) => {
      const active = i === index;
      scene.classList.toggle('is-active', active);
      scene.setAttribute('aria-hidden', String(!active));
      scene.inert = !active;
      if (!active) $('video', scene).pause();
    });
    deckButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }

  function configureDeck() {
    const next = wideScreen.matches && !reducedMotion.matches;
    if (next !== deckEnabled) {
      deckEnabled = next;
      deck.classList.toggle('animated-deck', next);
      activeScene = -1;
      scenes.forEach(scene => {
        scene.inert = false;
        scene.removeAttribute('aria-hidden');
        scene.classList.add('is-active');
      });
      pauseAllVideos();
    }
    if (deckEnabled) activateScene(0);
    measure();
  }

  deckButtons.forEach(button => {
    button.addEventListener('click', () => {
      const index = Number(button.dataset.scene);
      if (!deckEnabled) return;
      window.scrollTo({
        top: layout.deckTop + layout.deckTravel * ((index + 0.25) / scenes.length),
        behavior: reducedMotion.matches ? 'instant' : 'smooth'
      });
    });
  });

  function updateScroll() {
    framePending = false;
    const y = scrollY;
    const viewport = innerHeight;
    const compactHeader = header.classList.contains('scrolled') ? y > 32 : y > 110;
    header.classList.toggle('scrolled', compactHeader);
    const onLight = layout.lightSections.some(section => y + 60 >= section.top && y + 60 < section.bottom);
    header.classList.toggle('on-light', onLight);
    const scrollRange = Math.max(1, document.documentElement.scrollHeight - viewport);
    progressBar.style.transform = 'scaleX(' + clamp(y / scrollRange) + ')';

    layout.navSections.forEach(section => {
      const range = section.link.dataset.nav === 'work' ? layout.deckHeight + section.height + moreSection.offsetHeight : section.height;
      section.link.classList.toggle('active', y + viewport * 0.35 >= section.top && y + viewport * 0.35 < section.top + range);
    });

    if (deckEnabled) {
      const p = clamp((y - layout.deckTop) / layout.deckTravel);
      activateScene(Math.min(scenes.length - 1, Math.floor(p * scenes.length)));
      const inDeck = y + viewport > layout.deckTop + 100 && y < layout.deckTop + layout.deckHeight;
      if (inDeck) playSceneVideo(scenes[activeScene]);
      else pauseAllVideos();
    } else {
      scenes.forEach(scene => {
        const rect = scene.getBoundingClientRect();
        if (rect.top < viewport * 0.7 && rect.bottom > viewport * 0.3) playSceneVideo(scene);
        else $('video', scene).pause();
      });
    }

    paintReel();

    paintOrbit();
  }

  function schedule() {
    if (!framePending) {
      framePending = true;
      requestAnimationFrame(updateScroll);
    }
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', () => {
    if (innerWidth > 800 && !mobileNav.hidden) closeMenu();
    configureDeck();
    configureReel();
  }, { passive: true });
  window.addEventListener('load', measure, { once: true });
  document.fonts?.ready.then(measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);

  function paintOrbit() {
    if (!layout.orbitWidth || !layout.orbitHeight) return;
    const radiusX = layout.orbitWidth * 0.43;
    const radiusY = layout.orbitHeight * 0.44;
    const centerX = layout.orbitWidth / 2;
    const centerY = layout.orbitHeight * 0.51;
    orbitCards.forEach((card, index) => {
      const angle = Math.PI + index / orbitCards.length * Math.PI * 2 + orbitPhase;
      const x = centerX + Math.cos(angle) * radiusX;
      const y = centerY + Math.sin(angle) * radiusY;
      const rotation = Math.cos(angle) * 56;
      const scale = 0.94 + (Math.sin(angle) + 1) * 0.03;
      card.style.transform = 'translate3d(' + x.toFixed(3) + 'px,' + y.toFixed(3) + 'px,0) translate(-50%,-50%) rotate(' + rotation.toFixed(3) + 'deg) scale(' + scale.toFixed(4) + ')';
    });
  }

  function startOrbit() {
    if (!orbitFrame && orbitVisible && !document.hidden && !reducedMotion.matches) {
      orbitLastTime = 0;
      orbitFrame = requestAnimationFrame(animateOrbit);
    }
  }

  function animateOrbit(time) {
    orbitFrame = 0;
    if (!orbitVisible || document.hidden || reducedMotion.matches) {
      orbitLastTime = 0;
      return;
    }
    const elapsed = orbitLastTime ? Math.min(0.05, (time - orbitLastTime) / 1000) : 0;
    orbitLastTime = time;
    if (!orbitPaused && !orbitFocused && !document.querySelector('dialog[open]')) {
      orbitPhase = (orbitPhase + elapsed * Math.PI * 2 / 160) % (Math.PI * 2);
      paintOrbit();
    }
    orbitFrame = requestAnimationFrame(animateOrbit);
  }

  function configureOrbit() {
    cancelAnimationFrame(orbitFrame);
    orbitFrame = 0;
    orbitLastTime = 0;
    paintOrbit();
    startOrbit();
  }

  orbitToggle.addEventListener('click', () => {
    orbitPaused = !orbitPaused;
    orbitToggle.setAttribute('aria-pressed', String(orbitPaused));
    orbitToggle.setAttribute('aria-label', orbitPaused ? 'Resume circular gallery' : 'Pause circular gallery');
    $('.orbit-toggle-symbol', orbitToggle).textContent = orbitPaused ? '▶' : 'Ⅱ';
    $('.orbit-toggle-label', orbitToggle).textContent = orbitPaused ? 'Resume gallery' : 'Pause gallery';
    startOrbit();
  });

  orbit.addEventListener('focusin', event => {
    const card = event.target instanceof Element ? event.target.closest('.orbit-card') : null;
    if (!card || !card.matches(':focus-visible')) return;
    orbitFocused = true;
    const index = orbitCards.indexOf(card);
    const target = -Math.PI / 2 - Math.PI - index / orbitCards.length * Math.PI * 2;
    orbitPhase = (target % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    paintOrbit();
  });
  orbit.addEventListener('focusout', () => {
    queueMicrotask(() => {
      orbitFocused = !!orbit.querySelector(':focus-visible');
      startOrbit();
    });
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      orbitVisible = entries[0].isIntersecting;
      if (orbitVisible) startOrbit();
      else {
        cancelAnimationFrame(orbitFrame);
        orbitFrame = 0;
        orbitLastTime = 0;
      }
    }, { threshold: 0.01 }).observe(contact);
  } else {
    orbitVisible = true;
  }

  function paintReel() {
    if (!reelPitch || reducedMotion.matches) return;
    const width = reelViewport.clientWidth;
    const position = reelViewport.scrollLeft;
    reelAllCards.forEach((card, index) => {
      const center = index * reelPitch + reelCards[0].offsetWidth / 2 - position;
      const distance = clamp((center - width / 2) / (width / 2 + reelPitch), -1.3, 1.3);
      const edge = Math.min(1, Math.abs(distance));
      card.style.setProperty('--card-shift', (edge * edge * 18).toFixed(2) + 'px');
      card.style.setProperty('--card-rotate', (distance * 2.2).toFixed(2) + 'deg');
      card.style.setProperty('--card-scale', (1 - edge * 0.035).toFixed(4));
      card.style.setProperty('--card-opacity', (1 - edge * edge * 0.26).toFixed(3));
    });
  }

  function startReel() {
    if (!reelFrame && reelVisible && !document.hidden && !reducedMotion.matches && reelSpan) {
      reelLastTime = 0;
      reelFrame = requestAnimationFrame(animateReel);
    }
  }

  function animateReel(time) {
    reelFrame = 0;
    if (!reelVisible || document.hidden || reducedMotion.matches || !reelSpan) {
      reelLastTime = 0;
      return;
    }
    const elapsed = reelLastTime ? Math.min(0.05, (time - reelLastTime) / 1000) : 0;
    reelLastTime = time;
    const paused = reelPaused || reelHovered || reelFocused || time < reelManualUntil || !!document.querySelector('dialog[open]');
    const targetSpeed = paused ? 0 : (finePointer.matches ? 46 : 32);
    reelSpeed += (targetSpeed - reelSpeed) * (1 - Math.exp(-elapsed * 7));
    if (reelSpeed > 0.03 && elapsed) {
      let next = reelViewport.scrollLeft + reelSpeed * elapsed;
      if (!paused && next >= reelSpan) next %= reelSpan;
      reelViewport.scrollLeft = next;
      paintReel();
    }
    reelFrame = requestAnimationFrame(animateReel);
  }

  function configureReel() {
    const gap = parseFloat(getComputedStyle(reelTrack).columnGap) || 35;
    const oldSpan = reelSpan;
    const oldPosition = reelViewport.scrollLeft;
    reelPitch = reelCards[0].offsetWidth + gap;
    reelSpan = reelPitch * reelCards.length;
    const copies = reducedMotion.matches ? 0 : Math.ceil(reelViewport.clientWidth / reelSpan) + 1;
    const needed = copies * reelCards.length;
    const existing = $$('.reel-copy', reelTrack);
    if (existing.length !== needed) {
      existing.forEach(card => card.remove());
      const fragment = document.createDocumentFragment();
      for (let i = 0; i < copies; i += 1) {
        reelCards.forEach(card => {
          const copy = card.cloneNode(true);
          copy.classList.add('reel-copy');
          copy.setAttribute('aria-hidden', 'true');
          copy.tabIndex = -1;
          fragment.append(copy);
        });
      }
      reelTrack.append(fragment);
    }
    reelAllCards = $$('.reel-card', reelTrack);
    moreSection.classList.toggle('is-looping', !reducedMotion.matches);
    reelViewport.classList.toggle('reel-animated', !reducedMotion.matches);
    if (oldSpan && !reducedMotion.matches) reelViewport.scrollLeft = (oldPosition % oldSpan) / oldSpan * reelSpan;
    if (reducedMotion.matches) {
      cancelAnimationFrame(reelFrame);
      reelFrame = 0;
      reelLastTime = 0;
      reelSpeed = 0;
      reelCards.forEach(card => {
        ['--card-shift', '--card-rotate', '--card-scale', '--card-opacity'].forEach(key => card.style.removeProperty(key));
      });
    }
    paintReel();
    startReel();
  }

  function moveReel(direction) {
    reelManualUntil = performance.now() + 6500;
    reelSpeed = 0;
    if (reelSpan && !reducedMotion.matches) {
      let position = reelViewport.scrollLeft % reelSpan;
      if (direction < 0 && position < reelPitch) position += reelSpan;
      reelViewport.scrollLeft = position;
    }
    reelViewport.scrollBy({ left: direction * reelPitch, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    startReel();
  }

  $('.reel-next').addEventListener('click', () => moveReel(1));
  $('.reel-prev').addEventListener('click', () => moveReel(-1));
  reelPause.addEventListener('click', () => {
    reelPaused = !reelPaused;
    reelPause.setAttribute('aria-pressed', String(reelPaused));
    reelPause.setAttribute('aria-label', reelPaused ? 'Resume project motion' : 'Pause project motion');
    $('span', reelPause).textContent = reelPaused ? '▶' : 'Ⅱ';
    startReel();
  });
  reelViewport.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch') reelHovered = true;
  });
  reelViewport.addEventListener('pointerleave', () => {
    reelHovered = false;
    startReel();
  });
  reelViewport.addEventListener('pointerdown', () => {
    reelManualUntil = performance.now() + 6500;
  }, { passive: true });
  reelViewport.addEventListener('wheel', event => {
    if (Math.abs(event.deltaX) > 1 || event.shiftKey) reelManualUntil = performance.now() + 6500;
  }, { passive: true });
  reelViewport.addEventListener('keydown', () => { reelFocused = true; });
  reelViewport.addEventListener('focusin', () => {
    reelFocused = !!reelViewport.querySelector(':focus-visible');
  });
  reelViewport.addEventListener('focusout', () => {
    queueMicrotask(() => {
      reelFocused = !!reelViewport.querySelector(':focus-visible');
      startReel();
    });
  });
  reelViewport.addEventListener('scroll', paintReel, { passive: true });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      reelVisible = entries[0].isIntersecting;
      if (reelVisible) startReel();
      else {
        cancelAnimationFrame(reelFrame);
        reelFrame = 0;
        reelLastTime = 0;
      }
    }, { threshold: 0.04 }).observe(moreSection);
  } else {
    reelVisible = true;
  }

  const partnerships = {
    studios: { number: '01 / TECHNOLOGY STUDIOS', title: 'Your expertise. A wider horizon.', text: 'Bring your engineering strengths to projects beyond your usual market. We help align the brief, the right opportunity, and a practical way of working together.', cta: 'Become a studio partner' },
    products: { number: '02 / PRODUCT TEAMS', title: 'A fresh perspective. The right support.', text: 'Connect with complementary design and development expertise for your next launch, redesign, or product chapter. We coordinate the scope and the conversation.', cta: 'Talk about your product' },
    founders: { number: '03 / AMBITIOUS FOUNDERS', title: 'From a first idea to the right team.', text: 'Start with a clear brief. We define what needs building, plan the design and development, and agree milestones before the project begins.', cta: 'Share your ambition' },
    design: { number: '04 / CREATIVE PARTNERS', title: 'Good design meets thoughtful engineering.', text: 'Partner on identity, product design, and digital experiences. We connect creative direction with the technical people who can bring it to life.', cta: 'Explore a collaboration' },
    asia: { number: '05 / ACROSS ASIA', title: 'Local expertise. Broader possibilities.', text: 'For teams in Asia exploring projects with Europe and North America. We clarify the brief, communication needs, and responsibilities before agreeing a collaboration.', cta: 'Start a cross-border conversation' },
    west: { number: '06 / EUROPE & THE AMERICAS', title: 'New connections. A shared direction.', text: 'For businesses in Europe and North America exploring technology collaboration with Asia. We assess the skills needed and agree scope and communication before work begins.', cta: 'Find your connection' }
  };
  const partnerGrid = $('.partner-grid');
  const partnerDetail = $('.partner-detail');
  const partnerButtons = $$('[data-partner]');
  const defaultPartner = { number: 'YOUR NEXT CONNECTION', title: 'It starts with a conversation.', text: 'We start with your goals, confirm the expertise needed, and agree responsibilities before work begins.', cta: 'Discuss a partnership' };
  let selectedPartner = '';
  partnerButtons.forEach(button => {
    button.addEventListener('click', () => {
      const key = button.dataset.partner;
      selectedPartner = selectedPartner === key ? '' : key;
      const detail = partnerships[selectedPartner] || defaultPartner;
      partnerButtons.forEach(tile => tile.setAttribute('aria-pressed', String(tile.dataset.partner === selectedPartner)));
      partnerGrid.classList.toggle('has-selection', !!selectedPartner);
      $('.detail-number', partnerDetail).textContent = detail.number;
      $('h3', partnerDetail).textContent = detail.title;
      $('p', partnerDetail).textContent = detail.text;
      const detailLink = $('.underlined-link', partnerDetail);
      detailLink.replaceChildren(document.createTextNode(detail.cta + ' '));
      const arrow = document.createElement('span');
      arrow.textContent = '↗';
      detailLink.append(arrow);
      partnerDetail.classList.remove('is-changing');
      requestAnimationFrame(() => partnerDetail.classList.add('is-changing'));
      if (selectedPartner && innerWidth <= 800) {
        partnerDetail.scrollIntoView({ block: 'center', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      }
    });
  });

  const projects = {
    meridian: { title: 'Meridian', image: 'meridian-platform.webp', type: 'ORIGINAL PLATFORM DESIGN EXPLORATION', description: 'A considered direction for an international logistics platform. Clear tracking, a structured interface, and a restrained route map explore how complex operations can feel straightforward.', disciplines: ['Product direction', 'Platform design', 'UI/UX'] },
    aurea: { title: 'Aurea', image: 'aurea-studio.webp', type: 'ORIGINAL WEBSITE DESIGN EXPLORATION', description: 'An editorial architecture website study built around proportion, quiet typography, and generous photography. A digital home for work that deserves room to breathe.', disciplines: ['Art direction', 'Web design', 'Visual identity'] },
    serein: { title: 'Serein', image: 'serein-hospitality.webp', type: 'ORIGINAL HOSPITALITY DESIGN EXPLORATION', description: 'A calm hospitality experience across desktop and mobile. Warm images, a simple booking direction, and a thoughtful visual rhythm explore a more personal way to discover a place.', disciplines: ['Hospitality', 'Responsive design', 'UI/UX'] },
    atlas: { title: 'Atlas', image: 'atlas-platform.webp', type: 'ORIGINAL PLATFORM EXPLORATION', description: 'A digital platform study that brings clarity to financial information. A measured visual system, structured dashboards, and a calm interface turn a complex brief into a coherent experience.', disciplines: ['Product direction', 'UI/UX', 'Digital platform'] },
    forma: { title: 'Forma', image: 'forma-commerce.webp', type: 'ORIGINAL COMMERCE EXPLORATION', description: 'An editorial commerce direction built around space, contrast, and a strong visual point of view. A responsive design study spanning desktop and tablet, with a clear path from discovery to product.', disciplines: ['Art direction', 'Brand experience', 'E-commerce'] },
    planora: { title: 'Planora', image: 'planora-mobile.webp', type: 'ORIGINAL MOBILE DESIGN EXPLORATION', description: 'A visual direction for a calmer planning experience. Considered hierarchy, flexible calendars, and focused moments explore how a productivity product can make a busy day feel more manageable.', disciplines: ['Product thinking', 'Mobile design', 'UI/UX'] },
    quantum: { title: 'QuantumYield', image: 'quantum-hd.webp', type: 'VISUAL EXPLORATION / REFERENCE STUDY', description: 'An independent visual study of a finance interface and its presentation. A cinematic palette and a focused composition explore the relationship between a digital product and its brand.', disciplines: ['Web direction', 'Visual design'] },
    solana: { title: 'SolanaTap', image: 'solana-hd.webp', type: 'VISUAL EXPLORATION / REFERENCE STUDY', description: 'A mobile payment interface study focused on legibility, restraint, and a consistent visual language across a compact screen. Presented as a concept, rather than a commissioned client project.', disciplines: ['Mobile direction', 'Interface design'] },
    cryptomus: { title: 'Cryptomus', image: 'cryptomus-hd.webp', type: 'VISUAL EXPLORATION / REFERENCE STUDY', description: 'An independent art-direction study combining sculptural metallic forms with a deep blue digital environment. An exploration of composition, material, and digital storytelling.', disciplines: ['Art direction', '3D visual study'] },
    x2664: { title: 'x2664', image: 'x2664-hd.webp', type: 'VISUAL EXPLORATION / REFERENCE STUDY', description: 'A visual identity exploration built around teal light, translucent surfaces, and an immersive screen composition. An independent study of how a brand can inhabit a digital space.', disciplines: ['Brand direction', 'Visual identity'] }
  };
  const projectDialog = $('#project-dialog');
  const inquiryDialog = $('#inquiry-dialog');

  function openDialog(dialog, trigger) {
    closeMenu();
    lastTrigger = trigger || document.activeElement;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    cursor.classList.remove('is-visible');
  }

  document.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('[data-project]') : null;
    if (!button) return;
    const project = projects[button.dataset.project];
    if (!project) return;
    $('#project-title').textContent = project.title;
    $('#project-type').textContent = project.type;
    $('#project-description').textContent = project.description;
    $('#project-image').src = './assets/' + project.image;
    $('#project-image').alt = project.title + ' design exploration';
    const disciplines = $('#project-disciplines');
    disciplines.replaceChildren(...project.disciplines.map(label => {
      const span = document.createElement('span');
      span.textContent = label;
      return span;
    }));
    pauseAllVideos();
    openDialog(projectDialog, button.classList.contains('reel-copy') ? reelPause : button);
  });

  $('.contact-trigger').addEventListener('click', event => openDialog(inquiryDialog, event.currentTarget));
  $$('.dialog-close').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
  $$('.project-contact').forEach(link => link.addEventListener('click', () => projectDialog.close()));
  $$('dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      document.body.style.overflow = '';
      lastTrigger?.focus({ preventScroll: true });
      schedule();
      startReel();
      startOrbit();
    });
  });

  const inquiryNotification = $('#inquiry-notification');
  $('.notification-dismiss').addEventListener('click', () => {
    const restoreFocus=inquiryNotification.contains(document.activeElement);
    inquiryNotification.hidden=true;
    if(restoreFocus)lastTrigger?.focus({preventScroll:true});
  });
  const reviewTrack=$('.review-track');
  const reviewCopy=$('.review-set').cloneNode(true);
  reviewCopy.setAttribute('aria-hidden','true');
  reviewTrack.append(reviewCopy);
  const reviewPause=$('.review-pause');
  reviewPause.addEventListener('click',()=>{
    const paused=reviewPause.getAttribute('aria-pressed')!=='true';
    reviewPause.setAttribute('aria-pressed',String(paused));
    reviewTrack.classList.toggle('is-paused',paused);
    $('.review-pause-label').textContent=paused?'Resume reviews':'Pause reviews';
    reviewPause.querySelector('[aria-hidden]').textContent=paused?'▶':'Ⅱ';
  });

  let pendingInquiry = null;
  const inquiryFields = ['name', 'email', 'message'].map(name => $('#inquiry').elements.namedItem(name));
  function validateInquiryField(field) {
    const ar = document.documentElement.lang === 'ar';
    field.setCustomValidity('');
    let message = '';
    if (!field.value.trim()) {
      const messages = {
        name: ar ? 'أدخل اسمك لنعرف كيف نخاطبك.' : 'Please enter your name so we know how to address you.',
        email: ar ? 'أدخل بريدًا إلكترونيًا يمكننا الرد عليه.' : 'Please enter an email address we can reply to.',
        message: ar ? 'اكتب نبذة قصيرة عمّا تريد بناءه أو تحسينه.' : 'Please briefly describe what you want to build or improve.'
      };
      message = messages[field.name];
    } else if (field.name === 'email' && (field.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim()))) {
      message = ar ? 'أدخل بريدًا صالحًا، مثل name@example.com.' : 'Enter a valid email address, such as name@example.com.';
    }
    field.setCustomValidity(message);
    field.setAttribute('aria-invalid', String(!field.validity.valid));
  }
  inquiryFields.forEach(field => {
    field.addEventListener('invalid', () => validateInquiryField(field));
    field.addEventListener('input', () => {
      if (field.hasAttribute('aria-invalid')) validateInquiryField(field);
    });
  });
  $('#inquiry').addEventListener('reset', () => {
    inquiryFields.forEach(field => {
      field.setCustomValidity('');
      field.removeAttribute('aria-invalid');
    });
  });
  $('#inquiry').addEventListener('submit', async event => {
    event.preventDefault();
    const form=event.currentTarget;
    inquiryFields.forEach(validateInquiryField);
    if(!form.reportValidity()) return;
    const button=form.querySelector('button[type="submit"]');
    if(button.disabled) return;
    const data=Object.fromEntries(new FormData(form));
    for (const name of ['name', 'email', 'message']) data[name] = data[name].trim();
    const fingerprint=JSON.stringify(data);
    if(!pendingInquiry||pendingInquiry.fingerprint!==fingerprint)pendingInquiry={fingerprint,id:crypto.randomUUID()};
    const ar=document.documentElement.lang==='ar';
    button.disabled=true;form.setAttribute('aria-busy','true');
    $('#form-status').textContent=ar?'جارٍ إرسال طلبك…':'Sending your inquiry…';
    try{
      const response=await fetch('https://em-studios-inquiries.onrender.com/inquiries',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':pendingInquiry.id},body:JSON.stringify(data),signal:AbortSignal.timeout(90000)});
      const result=await response.json();
      if(!response.ok||!result.ok)throw new Error(response.status===503?'configuration':response.status===429?'limit':'delivery');
      $('#form-status').textContent='';
      form.reset();pendingInquiry=null;
      inquiryDialog.close();
      $('#inquiry-notification-message').textContent=ar?'تم إرسال استفسارك. سنرد على بريدك الإلكتروني.':'Your inquiry has been sent. We will reply to your email.';
      inquiryNotification.hidden=false;
    }catch(error){
      const messages = {
        configuration: ar ? 'خدمة الإرسال غير متاحة حاليًا. بقي النص في النموذج؛ يمكنك مراسلتنا مباشرة: contact@emstudios.tech' : 'Sending is temporarily unavailable. Your text is still in the form; email contact@emstudios.tech directly.',
        limit: ar ? 'أُرسلت محاولات كثيرة. انتظر 15 دقيقة قبل المحاولة مجددًا، أو راسل contact@emstudios.tech. بقي النص في النموذج.' : 'Too many attempts. Wait 15 minutes before retrying, or email contact@emstudios.tech. Your text is still in the form.',
        delivery: ar ? 'تعذّر تأكيد الإرسال. بقي النص في النموذج؛ حاول مجددًا أو راسل contact@emstudios.tech.' : 'We could not confirm sending. Your text is still in the form; retry or email contact@emstudios.tech.'
      };
      $('#form-status').textContent=messages[error.message]||messages.delivery;
    }
    finally{button.disabled=false;form.removeAttribute('aria-busy');}
  });

  function updatePointer() {
    cursorFrame = 0;
    if (!finePointer.matches || reducedMotion.matches) return;
    pointer.currentX += (pointer.x - pointer.currentX) * 0.27;
    pointer.currentY += (pointer.y - pointer.currentY) * 0.27;
    cursor.style.transform = 'translate3d(' + pointer.currentX.toFixed(2) + 'px,' + pointer.currentY.toFixed(2) + 'px,0)';
    if (Math.abs(pointer.x - pointer.currentX) + Math.abs(pointer.y - pointer.currentY) > 0.1) {
      cursorFrame = requestAnimationFrame(updatePointer);
    }
  }

  function configurePointer() {
    cursor.classList.toggle('enabled', finePointer.matches && !reducedMotion.matches);
    if (!finePointer.matches || reducedMotion.matches) {
      cursor.classList.remove('is-visible');
      cancelAnimationFrame(cursorFrame);
      cursorFrame = 0;
      heroVisual.style.cssText = '';
      scenes.forEach(scene => $('.case-peek', scene).style.cssText = '');
    }
  }

  document.addEventListener('pointermove', event => {
    if (!finePointer.matches || reducedMotion.matches || event.pointerType === 'touch') return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    cursor.classList.add('is-visible');
    const target = event.target instanceof Element ? event.target : null;
    cursor.classList.toggle('over-project', !!target?.closest('[data-project]'));
    cursor.classList.toggle('over-link', !!target?.closest('a,button,summary,input,select,textarea'));
    if (!cursorFrame) cursorFrame = requestAnimationFrame(updatePointer);
    if (scrollY < layout.heroHeight) {
      const x = event.clientX / innerWidth - 0.5;
      const y = event.clientY / innerHeight - 0.5;
      heroVisual.style.setProperty('--hero-x', (x * 30).toFixed(2) + 'px');
      heroVisual.style.setProperty('--hero-y', (y * 22).toFixed(2) + 'px');
      heroVisual.style.setProperty('--hero-ry', (x * 7).toFixed(2) + 'deg');
      heroVisual.style.setProperty('--hero-rx', (-y * 5).toFixed(2) + 'deg');
    }
  }, { passive: true });
  document.addEventListener('pointerout', event => {
    if (!event.relatedTarget) cursor.classList.remove('is-visible');
  });
  scenes.forEach(scene => {
    const peek = $('.case-peek', scene);
    scene.addEventListener('pointermove', event => {
      if (!finePointer.matches || reducedMotion.matches) return;
      const rect = scene.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      peek.style.setProperty('--peek-x', (x * 70).toFixed(2) + 'px');
      peek.style.setProperty('--peek-y', (y * 55).toFixed(2) + 'px');
      peek.style.setProperty('--peek-rx', (-y * 8).toFixed(2) + 'deg');
      peek.style.setProperty('--peek-ry', (x * 9).toFixed(2) + 'deg');
    }, { passive: true });
    scene.addEventListener('pointerleave', () => { peek.style.cssText = ''; });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseAllVideos();
      cancelAnimationFrame(cursorFrame);
      cursorFrame = 0;
      cancelAnimationFrame(reelFrame);
      reelFrame = 0;
      reelLastTime = 0;
      cancelAnimationFrame(orbitFrame);
      orbitFrame = 0;
      orbitLastTime = 0;
    } else {
      schedule();
      startReel();
      startOrbit();
    }
  });

  reducedMotion.addEventListener('change', () => {
    configureReveals();
    configureDeck();
    configurePointer();
    configureReel();
    configureOrbit();
  });
  finePointer.addEventListener('change', configurePointer);
  configureReveals();
  configureDeck();
  configurePointer();
  configureReel();
  measure();
  configureOrbit();
})();
