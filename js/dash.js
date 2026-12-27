// Mike's Automobile Repair: interactive OBD-II code reader, 6 dashboard warning lights,
// Pause motion awareness, 3D splat kinetic hooks, and live Newburgh Mon-Sat hours.
(() => {
  const $ = (s) => document.querySelector(s);
  const screen = $('#screen');
  const hint = $('#hint');
  const count = $('#count');
  const auto = $('#auto');
  const lights = [...document.querySelectorAll('[data-code]')];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (!screen || !hint || !count || !auto || !lights.length) return;

  const read = new Set();
  let busy = false;

  const isMotionPaused = () =>
    calm.matches || Boolean(window.mikesMotion && window.mikesMotion.isPaused());

  const notes = {
    engine: [
      'P0300 · Check engine',
      'The engine computer logged a fault. Steady means get it scanned soon. Flashing often means a misfire—ease off and have it checked right away.',
      '“They scanned the code and helped us deal with the problem in less than 20 minutes.” — Olivier C.'
    ],
    oil: [
      'P0524 · Oil pressure',
      'The engine is losing oil pressure. Pull over somewhere safe and shut it off—driving on it can wreck the engine.',
      'Call Jeremy before you drive it in: 845-566-1200.'
    ],
    battery: [
      'P0562 · Battery & charging',
      'The charging system is not keeping up. It could be the battery, alternator, or serpentine belt. Test it before it leaves you stranded.',
      'Mike’s can load-test the battery and alternator on the spot.'
    ],
    brake: [
      'C0035 · Brake system',
      'The parking brake is engaged, brake fluid is low, or there is a hydraulic fault. If the pedal feels soft or low, do not drive it.',
      'Brakes are never a wait-and-see item—get them inspected first.'
    ],
    tire: [
      'C0750 · Tire pressure (TPMS)',
      'One or more tires is low. Check with a gauge and fill to the PSI printed on the driver door jamb sticker.',
      'Slow leak or nail? Quick plug or patch gets you rolling.'
    ],
    temp: [
      'P0217 · Engine temperature',
      'The engine is running hot. Pull over safely and let it cool—never open a hot radiator cap.',
      '“A single working day later it was ready for pickup.” — John B., on his radiator'
    ]
  };

  function show(code) {
    const entry = notes[code];
    const btn = lights.find((x) => x.dataset.code === code);
    if (!entry || !btn) return;

    const [title, means, line] = entry;
    screen.replaceChildren(
      ...[
        [title, 'code'],
        [means, ''],
        [line, 'shop-note']
      ].map(([t, cls]) => {
        const p = document.createElement('p');
        p.textContent = t;
        if (cls) p.className = cls;
        return p;
      })
    );

    lights.forEach((x) => x.classList.toggle('now', x === btn));
    btn.classList.add('read');
    btn.setAttribute('aria-label', `${title}, read`);
    read.add(code);

    const left = 6 - read.size;
    count.textContent = left ? `${left} light${left > 1 ? 's' : ''} on` : 'All clear';
    count.classList.toggle('is-clear', left === 0);
    hint.textContent = left
      ? `${left} warning light${left > 1 ? 's' : ''} left. Tap another.`
      : "Dash is clear. That's what Mike's does.";

    const tone = btn.classList.contains('red') ? 'red' : 'amber';
    window.dispatchEvent(
      new CustomEvent('mikes:light', { detail: { code, tone, remaining: left } })
    );

    if (left === 0) clear();
  }

  function clear() {
    auto.textContent = 'Turn the key again';
    window.dispatchEvent(new CustomEvent('mikes:clear'));
    if (isMotionPaused()) return;
    ['n1', 'n2'].forEach((id) => {
      const n = $('#' + id);
      if (!n) return;
      n.style.transform = 'rotate(180deg)';
      setTimeout(() => {
        n.style.transform = 'rotate(20deg)';
      }, 1250);
    });
  }

  function reset() {
    read.clear();
    lights.forEach((b) => {
      b.classList.remove('read', 'now');
      b.removeAttribute('aria-label');
    });
    ['n1', 'n2'].forEach((id) => {
      const n = $('#' + id);
      if (n) n.style.transform = '';
    });
    count.textContent = '6 lights on';
    count.classList.remove('is-clear');
    hint.textContent = 'Six lights on. Tap any icon to scan it.';
    screen.replaceChildren(
      ...['Tap a light on the dash.', 'Each one gets read out here in plain English.'].map(
        (t, i) => {
          const p = document.createElement('p');
          p.textContent = t;
          if (i === 0) p.className = 'code';
          return p;
        }
      )
    );
    auto.textContent = 'Read them all for me';
    window.dispatchEvent(new CustomEvent('mikes:reset'));
  }

  lights.forEach((b) =>
    b.addEventListener('click', () => {
      if (!busy) show(b.dataset.code);
    })
  );

  auto.addEventListener('click', async () => {
    if (busy) return;
    if (read.size === 6) return reset();
    busy = true;
    const delay = isMotionPaused() ? 120 : 950;
    for (const b of lights) {
      if (!read.has(b.dataset.code)) {
        show(b.dataset.code);
        await new Promise((r) => setTimeout(r, delay));
      }
    }
    busy = false;
  });

  // Live Newburgh, NY Mon-Sat shop status (hero lede + sticky header pill)
  const now = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23',
    month: 'numeric',
    day: 'numeric'
  }).formatToParts(new Date());

  const part = (t) => now.find((p) => p.type === t).value;
  const mins = +part('hour') * 60 + +part('minute');
  const day = part('weekday');
  const date = `${part('month')}/${part('day')}`;
  const hours = day === 'Sun' ? null : day === 'Sat' ? [540, 930] : [540, 1050];
  const holiday = ['1/1', '7/4', '12/25'].includes(date);
  const isOpen = !holiday && Boolean(hours && mins >= hours[0] && mins < hours[1]);

  const openEl = $('#open');
  if (openEl) {
    openEl.textContent = holiday
      ? 'Holiday today — call first.'
      : isOpen
        ? 'Open now on South Plank Road.'
        : 'Closed now — open Mon–Fri 9–5:30 & Sat 9–3:30.';
  }

  const pill = $('#status-pill');
  const pillText = $('#status-text');
  if (pill && pillText) {
    pill.dataset.state = holiday ? 'closed' : isOpen ? 'open' : 'closed';
    pillText.textContent = holiday ? 'Holiday' : isOpen ? 'Open now' : 'Closed now';
  }
})();
