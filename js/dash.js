// Mike's Automobile Repair: tap a warning light, the code reader explains it. Read all six and the dash goes dark.
const $ = s => document.querySelector(s);                              // short way to grab one element
const screen = $('#screen'), hint = $('#hint'), count = $('#count'), auto = $('#auto'); // the parts we change
const lights = [...document.querySelectorAll('[data-code]')];          // the six buttons
const calm = matchMedia('(prefers-reduced-motion: reduce)');           // did the visitor ask for less motion?
const read = new Set();                                                // which lights have been read
let busy = false;                                                      // auto-read running?

const notes = {                                                        // what each light means: name, meaning, what to do, the shop's line
  engine: ['Check engine', 'The engine computer logged a fault. Steady means get it scanned soon. Flashing often means a misfire: ease off and get it looked at right away.', '“They scanned the code and helped us deal with the problem in less than 20 minutes.” Olivier C.'],
  oil: ['Oil pressure', 'The engine is losing oil pressure. Pull over somewhere safe and shut it off. Driving on it can wreck the engine.', 'Call before you drive it in.'],
  battery: ['Battery', "The charging system isn't keeping up. It could be the battery, the alternator or a belt. Get it checked before it leaves you stranded.", 'Mike’s can test it.'],
  brake: ['Brakes', "The parking brake is on, the brake fluid is low, or there's a brake problem. If the pedal feels soft or low, don't drive it.", 'Brakes are not a wait-and-see thing.'],
  tire: ['Tire pressure', "One or more tires is low. Check them with a gauge and fill to the number on the sticker inside the driver's door.", 'A slow leak can be patched.'],
  temp: ['Engine temp', "The engine is running hot. Pull over and let it cool. Never open a hot radiator cap.", '“A single working day later it was ready for pickup.” John B., on his radiator']
};

function show(code) {                                                  // read one light
  const [name, means, line] = notes[code], b = lights.find(x => x.dataset.code === code); // its words and its button
  screen.replaceChildren(...[[name, 'code'], [means], [line]].map(([t, c]) => { const p = document.createElement('p'); p.textContent = t; if (c) p.className = c; return p; })); // three lines on the screen
  lights.forEach(x => x.classList.toggle('now', x === b));             // outline the one being read
  b.classList.add('read');                                             // the light goes dark
  b.setAttribute('aria-label', `${name}, read`);                       // screen readers hear it's done
  read.add(code);                                                      // remember it
  const r = screen.getBoundingClientRect();                            // where the screen is now
  if (r.bottom > innerHeight) screen.parentElement.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); // on a phone the reader sits below the lights: bring it into view
  const left = 6 - read.size;                                          // lights still on
  count.textContent = left ? `${left} light${left > 1 ? 's' : ''} on` : 'All clear'; // the reader's counter
  hint.textContent = left ? `${left} to go.` : "Dash is clear. That's what Mike's does."; // what to do next
  if (!left) clear();                                                  // last one
}
function clear() {                                                     // all six read
  auto.textContent = 'Turn the key again';                             // the helper becomes a reset
  if (calm.matches) return;                                            // no needle sweep for less motion
  ['n1', 'n2'].forEach(id => { const n = $('#' + id); n.style.transform = 'rotate(180deg)'; setTimeout(() => (n.style.transform = 'rotate(20deg)'), 1400); }); // needles sweep up, settle at idle
}
function reset() {                                                     // all lights back on
  read.clear();                                                        // forget everything
  lights.forEach(b => { b.classList.remove('read', 'now'); b.removeAttribute('aria-label'); }); // lights on again
  ['n1', 'n2'].forEach(id => ($('#' + id).style.transform = ''));      // needles down
  count.textContent = '6 lights on'; hint.textContent = 'Six lights on. Tap one.'; // counter and hint back
  screen.replaceChildren(...['Tap a light on the dash.', 'Each one gets read out here in plain English.'].map((t, i) => { const p = document.createElement('p'); p.textContent = t; if (!i) p.className = 'code'; return p; })); // screen back
  auto.textContent = 'Read them all for me';                           // helper back
}
lights.forEach(b => b.addEventListener('click', () => { if (!busy) show(b.dataset.code); })); // tap a light
auto.addEventListener('click', async () => {                           // the helper button
  if (busy) return;                                                    // already going
  if (read.size === 6) return reset();                                 // start over
  busy = true;                                                         // one at a time
  for (const b of lights) if (!read.has(b.dataset.code)) { show(b.dataset.code); await new Promise(r => setTimeout(r, calm.matches ? 200 : 1200)); } // read what's left, in order
  busy = false;                                                        // done
});

const now = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23', month: 'numeric', day: 'numeric' }).formatToParts(new Date()); // the time in Newburgh
const part = t => now.find(p => p.type === t).value;                   // read one piece of it
const mins = +part('hour') * 60 + +part('minute'), day = part('weekday'), date = `${part('month')}/${part('day')}`; // minutes, day, date
const hours = day === 'Sun' ? null : day === 'Sat' ? [540, 930] : [540, 1050]; // open and close, in minutes
const holiday = ['1/1', '7/4', '12/25'].includes(date);                // days a shop is likely shut whatever the listing says
$('#open').textContent = holiday ? 'Holiday today, so call first.' : hours && mins >= hours[0] && mins < hours[1] ? 'Open now.' : 'Closed now.'; // the answer
