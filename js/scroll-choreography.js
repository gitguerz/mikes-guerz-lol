/* Mike's Automobile Repair — Editorial Scroll Transition System & Accessible Chrome
   Zero scroll-hijacking: native scrolling stays 100% untouched.
   Features: GPU-composited amber-to-emerald scroll hairline, scan-line reveals,
   mobile fast-flick safety sweep, 3D splat scene morphing, accessible mobile drawer,
   and synced Pause motion toggle. */
(() => {
  const root = document.documentElement;
  const body = document.body;
  const reducedMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileMQ = window.matchMedia('(max-width: 720px)');

  let paused = reducedMQ.matches;
  const motionButtons = [...document.querySelectorAll('[data-motion-toggle]')];
  const progressFill = document.querySelector('.scroll-rail__fill');
  const navLinks = [...document.querySelectorAll('.nav a[href^="#"]')];
  const scenes = [...document.querySelectorAll('[data-scene]')];
  const reveals = [...document.querySelectorAll('[data-reveal]')];

  window.mikesMotion = {
    isPaused: () => paused
  };

  function syncMotionUI() {
    body.classList.toggle('motion-paused', paused);
    motionButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(paused));
      btn.textContent = paused ? 'Resume motion' : 'Pause motion';
    });
    if (paused) {
      reveals.forEach((el) => el.classList.add('is-visible'));
    }
    window.dispatchEvent(new CustomEvent('mikes:motion', { detail: { paused } }));
  }

  motionButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      paused = !paused;
      syncMotionUI();
    });
  });

  reducedMQ.addEventListener('change', (e) => {
    paused = e.matches;
    syncMotionUI();
  });

  if (!paused) {
    root.classList.add('js-choreo');
  }
  syncMotionUI();

  // Assign staggered delays inside groups
  document.querySelectorAll('[data-stagger-group]').forEach((group) => {
    const step = mobileMQ.matches ? 45 : 70;
    const kids = [...group.querySelectorAll('[data-reveal]')];
    kids.forEach((el, idx) => {
      el.style.setProperty('--stagger', `${Math.min(idx, 5) * step}ms`);
    });
  });

  // IntersectionObserver for scan-line reveals
  if ('IntersectionObserver' in window && reveals.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.06,
        rootMargin: mobileMQ.matches ? '0px 0px -4% 0px' : '0px 0px -8% 0px'
      }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  // Scroll progress hairline, active nav highlight, scene morph, and fast-flick safety sweep
  let ticking = false;
  let lastScene = 'hero';

  function updateScroll() {
    ticking = false;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docH > 0 ? Math.min(1, Math.max(0, window.scrollY / docH)) : 0;

    if (progressFill) {
      progressFill.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    const vh = window.innerHeight;
    for (let i = 0; i < reveals.length; i++) {
      const el = reveals[i];
      if (!el.classList.contains('is-visible')) {
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 0.96) {
          el.classList.add('is-visible');
        }
      }
    }

    let currentScene = lastScene;
    let activeId = '';
    const probeY = vh * 0.38;
    for (let i = 0; i < scenes.length; i++) {
      const rect = scenes[i].getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom > probeY * 0.4) {
        currentScene = scenes[i].dataset.scene;
        activeId = scenes[i].id || '';
      }
    }

    if (currentScene !== lastScene) {
      lastScene = currentScene;
      window.dispatchEvent(
        new CustomEvent('mikes:scene', { detail: { scene: currentScene, progress } })
      );
    }

    navLinks.forEach((link) => {
      const match = activeId && link.getAttribute('href') === `#${activeId}`;
      if (match) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScroll);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  updateScroll();

  // Accessible Mobile Disclosure Drawer
  const menuToggle = document.getElementById('menu-toggle');
  const drawer = document.getElementById('mobile-drawer');

  if (menuToggle && drawer) {
    function setDrawer(open) {
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.textContent = open ? 'Close' : 'Menu';
      drawer.hidden = !open;
    }

    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setDrawer(!isOpen);
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawer(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setDrawer(false);
        menuToggle.focus();
      }
    });
  }
})();
