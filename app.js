import {
  CATEGORIES, FOOD, MODES, ROME, api, arch, boundsOf, createMap, drawLine, esc, formatDistance, formatDuration,
  haversine, icon, maplibregl, matchesReel, photoUrl, placeArch, playerHtml, posterUrl, reelChips, SOCIALS, supportOptions, targa, toast,
} from './shared.js';
import { announceAt, createTracker, stepText, turnAngle } from './guide.js';

const $ = (id) => document.getElementById(id);
const view = $('view');
const panel = $('panel');
const COLORS = { foot: '#8c1d34', bike: '#17603f' };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isPhone = () => innerWidth < 800;

const state = {
  places: [], routes: [], reels: [], supportLink: '',
  mode: localStorage.getItem('mode') === 'foot' ? 'foot' : 'bike',
  category: null,
  hasReel: null, // 'yes' | 'no' | null
  me: null,
  drop: null, // point chosen freely on the map
};
let map;
const pins = new Map();
const place = (id) => state.places.find((p) => p.id === Number(id));
const reelsOf = (id) => state.reels.filter((r) => r.place_id === id);
const reelsOfRoute = (id) => state.reels.filter((r) => r.route_ids.includes(id));

/* ---------- map helpers ---------- */

function padding() {
  return isPhone()
    ? { top: 70, left: 45, right: 45, bottom: innerHeight * 0.54 + 25 }
    : { top: 80, left: 400 + 70, right: 70, bottom: 60 };
}
function flyTo(point, zoom = 15.5) {
  map.flyTo({ center: [point.lng, point.lat], zoom: Math.max(zoom, map.getZoom()), padding: padding(), bearing: 0, pitch: 0, animate: !reduceMotion });
}
function fit(coordinates) {
  map.fitBounds(boundsOf(coordinates), { padding: padding(), maxZoom: 16, bearing: 0, pitch: 0, animate: !reduceMotion });
}

function buildPins() {
  for (const p of state.places) {
    const el = document.createElement('button');
    el.className = 'pin';
    el.setAttribute('aria-label', p.name);
    el.innerHTML = `<span>${placeArch(p, reelsOf(p.id)[0])}</span>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!nav) location.hash = `#/luogo/${p.id}`;
    });
    new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([p.lng, p.lat]).addTo(map);
    pins.set(p.id, el);
  }
}

/** Show only some pins (null = all), optionally numbered, with one highlighted. */
function showPins(ids = null, selected = null, numbered = false) {
  for (const [id, el] of pins) {
    el.hidden = ids !== null && !ids.includes(id);
    el.classList.toggle('on', id === selected);
    el.classList.toggle('stop', numbered);
    el.querySelector('.num')?.remove();
    if (numbered && ids.includes(id)) el.firstElementChild.insertAdjacentHTML('beforeend', `<span class="num">${ids.indexOf(id) + 1}</span>`);
  }
}

let dropMarker;
function showDrop(point) {
  dropMarker?.remove();
  dropMarker = null;
  if (!point) return;
  const el = document.createElement('div');
  el.className = 'drop';
  el.innerHTML = icon('pin');
  dropMarker = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([point.lng, point.lat]).addTo(map);
}

/* ---------- position ---------- */

let meMarker;
let watchId = null;
const positionListeners = new Set();

function setMe(pos) {
  state.me = pos;
  if (!meMarker) {
    const el = document.createElement('div');
    el.className = 'me';
    meMarker = new maplibregl.Marker({ element: el, rotationAlignment: 'map' });
    meMarker.setLngLat([pos.lng, pos.lat]).addTo(map);
  }
  meMarker.setLngLat([pos.lng, pos.lat]);
  const heading = Number.isFinite(pos.heading);
  meMarker.getElement().style.setProperty('--heading', heading ? 1 : 0);
  if (heading) meMarker.setRotation(pos.heading);
  $('locate').classList.add('on');
  positionListeners.forEach((fn) => fn(pos));
}

const GEO_ERRORS = {
  1: 'Posizione bloccata. Attivala nei permessi del browser per farti guidare.',
  2: 'Posizione non disponibile. Prova all’aperto.',
  3: 'Il GPS non risponde. Prova all’aperto.',
};

/** Resolves with the first fix, then keeps state.me updated. */
function startWatching() {
  if (watchId !== null && state.me) return Promise.resolve(state.me);
  if (!window.isSecureContext || !navigator.geolocation) {
    return Promise.reject(new Error('Il browser dà la posizione solo su connessione HTTPS.'));
  }
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  return new Promise((resolve, reject) => {
    watchId = navigator.geolocation.watchPosition(
      ({ coords: c }) => {
        if (nav?.simulated) return;
        setMe({ lat: c.latitude, lng: c.longitude, accuracy: c.accuracy, heading: c.speed > 0.7 ? c.heading : null });
        resolve(state.me);
      },
      (err) => {
        if (err.code === 1) {
          navigator.geolocation.clearWatch(watchId);
          watchId = null;
        }
        reject(new Error(GEO_ERRORS[err.code]));
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 },
    );
  });
}

const nearRome = (p) => haversine(p, { lng: ROME[0], lat: ROME[1] }) < 45000;

/* ---------- views ---------- */

function render(html) {
  view.innerHTML = html;
  view.scrollTop = 0;
}
const distanceLabel = (p) => (state.me && nearRome(state.me) ? `a ${formatDistance(haversine(state.me, p))}` : p.zone);
const backLink = (href = '#/', label = 'Indietro') => `<a class="back" href="${href}">${icon('back')}${label}</a>`;

const socialIcons = () => `<span class="socials">${SOCIALS.map((s) => `<a class="${s.key}" href="${s.url}" target="_blank" rel="noopener" aria-label="Seguimi su ${s.name}" title="${s.name}">${icon(s.key)}</a>`).join('')}</span>`;
const followRow = () => `<div class="follow-row"><strong>Seguimi</strong>${socialIcons()}</div>`;

/* the dock: main sections, always within thumb reach */

const SECTIONS = [
  { key: 'places', href: '#/', icon: 'map', label: 'Luoghi' },
  { key: 'routes', href: '#/percorsi', icon: 'route', label: 'Percorsi' },
  { key: 'food', href: '#/mangiare', icon: 'food', label: 'Dove mangiare' },
  { key: 'support', href: '#/spinta', icon: 'heart', label: 'Dammi una spinta' },
];
let section = null;

function bindDock() {
  const dock = $('dock');
  dock.innerHTML = `<span class="glider" aria-hidden="true"></span>${SECTIONS.map((s) => `<a href="${s.href}" data-section="${s.key}">${icon(s.icon)}<span>${s.label}</span></a>`).join('')}`;
  // Tapping the current section again goes back to the top, or opens the sheet.
  dock.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || a.getAttribute('href') !== (location.hash || '#/')) return;
    e.preventDefault();
    if (view.scrollTop > 0) view.scrollTo({ top: 0, behavior: 'smooth' });
    else setTall(!panel.classList.contains('tall'));
  });
  new ResizeObserver(moveGlider).observe(dock);
  document.fonts.ready.then(moveGlider);
}

function moveGlider() {
  const a = $('dock').querySelector('[aria-current]');
  if (!a) return;
  $('dock').style.setProperty('--x', `${a.offsetLeft}px`);
  $('dock').style.setProperty('--w', `${a.offsetWidth}px`);
}

/** Marks the current section; its content slides in from the side you are moving towards. */
function setSection(key) {
  const index = (k) => SECTIONS.findIndex((s) => s.key === k);
  const direction = section && Math.sign(index(key) - index(section));
  section = key;
  for (const a of $('dock').querySelectorAll('a')) {
    if (a.dataset.section === key) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  moveGlider();
  if (!direction || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const el of view.children) {
    el.animate([{ transform: `translateX(${direction * 36}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  }
}

const heading = (title, note = '') => `<header class="heading"><h2>${title}</h2>${note ? `<span>${note}</span>` : ''}</header>`;

/* places to eat: sponsored ones come first and always say so */

const byDistanceFrom = (point) => (a, b) => haversine(point, a) - haversine(point, b);
const foodPlaces = () => state.places.filter((p) => p.category === FOOD);
const sponsoredFirst = (a, b) => b.sponsored - a.sponsored;
const sponsorTag = (p) => (p.sponsored ? '<span class="sponsor">Sponsorizzato</span>' : '');

const foodRows = (list, note = distanceLabel) => `<ul class="food">${list.map((p) => `<li><a href="#/luogo/${p.id}">
  <span class="frame">${placeArch(p, reelsOf(p.id)[0])}</span>
  <span>${sponsorTag(p)}<strong>${esc(p.name)}</strong><span class="small">${esc(note(p))}</span></span></a></li>`).join('')}</ul>`;

/** Up to three places to eat within reach of the given points. */
function foodNearby(points, radius, exclude) {
  const distance = (p) => Math.min(...points.map((x) => haversine(x, p)));
  const list = foodPlaces().filter((p) => p.id !== exclude && distance(p) <= radius)
    .sort((a, b) => sponsoredFirst(a, b) || distance(a) - distance(b)).slice(0, 3);
  return list.length ? `<h3 class="section">Dove mangiare qui vicino</h3>${foodRows(list, (p) => `a ${formatDistance(distance(p))}`)}` : '';
}

/* support page: the bigger the push, the higher the bike climbs */

function supportView() {
  const options = state.supportLink ? supportOptions(state.supportLink) : [];
  render(`<div class="climb" aria-hidden="true"><svg viewBox="0 0 360 170">
      <circle cx="300" cy="46" r="26" fill="#f5bd3d"/>
      <path d="M0 150 360 62V170H0z" fill="#17603f"/><path d="M0 150 360 62" stroke="#f5bd3d" stroke-width="5"/>
      <g class="bike"><g transform="translate(34 119) rotate(-13.7)" fill="none" stroke="#1c202b" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
        <circle r="17"/><circle cx="51" r="17"/><path d="m0 0 16-21h24L23 1ZM23 1 14-28M8-29h11M51 0 38-29h8c7 0 6 9-1 8"/></g></g>
    </svg></div>
    <h2 class="support-title">Dammi una spinta</h2>
    <p class="body">Pedalo, filmo e monto tutto da solo. Se un reel o un percorso ti è piaciuto, una spinta mi aiuta a fare il prossimo.</p>
    ${options.length ? `<div class="pushes">${options.map((o, i) => `<a href="${esc(o.url)}" target="_blank" rel="noopener" ${o.paypal ? 'class="paypal"' : ''} data-push="${options.length > 1 ? i + 1 : 4}">${o.paypal ? icon('paypal') : ''}<span><strong>${o.label}</strong>${esc(o.note)}</span></a>`).join('')}</div>
      <p class="small">Contributo libero: l’app resta gratuita per tutti. Il pagamento avviene sul sito del servizio, qui non passa nessun dato.</p>`
    : '<p class="empty">I contributi aprono presto. Intanto la spinta migliore è seguirmi e mandare un reel a un amico.</p>'}
    ${followRow()}`);
  const climb = view.querySelector('.climb');
  view.querySelectorAll('[data-push]').forEach((a) => {
    const go = () => { climb.dataset.level = a.dataset.push; };
    a.addEventListener('pointerenter', go);
    a.addEventListener('focus', go);
  });
  drawLine(map, null);
  showPins();
}

function foodView() {
  let list = foodPlaces();
  if (state.me && nearRome(state.me)) list = list.sort(byDistanceFrom(state.me));
  list = list.toSorted(sponsoredFirst);
  render(`${heading('Dove mangiare', list.length ? `${list.length} locali` : '')}
    ${list.length ? foodRows(list) : '<p class="empty">I posti consigliati da Marco arrivano presto.</p>'}
    <p class="pitch">Hai un locale a Roma? <a href="${SOCIALS[0].url}" target="_blank" rel="noopener">Scrivimi su Instagram</a> per comparire qui.</p>`);
  drawLine(map, null);
  showPins(list.map((p) => p.id));
  if (list.length) fit(list.map((p) => [p.lng, p.lat]));
}

function homeView() {
  const placeHasReel = (p) => reelsOf(p.id).length > 0;
  const sights = state.places.filter((p) => p.category !== FOOD);
  const inCategory = sights.filter((p) => !state.category || p.category === state.category);
  let list = inCategory.filter((p) => matchesReel(state.hasReel, placeHasReel(p)));
  if (state.me && nearRome(state.me)) list = list.toSorted((a, b) => haversine(state.me, a) - haversine(state.me, b));
  const used = Object.entries(CATEGORIES).filter(([key]) => sights.some((p) => p.category === key));
  render(`${heading('Luoghi', `${list.length} da scoprire`)}
    <div class="chips" role="group" aria-label="Filtra per reel">${reelChips(inCategory, placeHasReel, state.hasReel)}</div>
    <div class="chips" role="group" aria-label="Filtra per categoria">
      <button data-category="" aria-pressed="${!state.category}">Tutti</button>
      ${used.map(([key, label]) => `<button data-category="${key}" aria-pressed="${state.category === key}">${label}</button>`).join('')}
    </div>
    ${list.length ? `<ul class="grid">${list.map((p) => `<li><a class="card" href="#/luogo/${p.id}">
        <span class="frame">${placeArch(p, reelsOf(p.id)[0])}</span><strong>${esc(p.name)}</strong><small>${esc(distanceLabel(p))}</small></a></li>`).join('')}</ul>`
    : `<p class="empty">${sights.length ? 'Nessun luogo con questi filtri.' : 'Ancora nessun luogo pubblicato.'}</p>`}`);
  drawLine(map, null);
  showPins(list.map((p) => p.id));
}

const routeFacts = (r) => [r.distance && formatDistance(r.distance), r.duration && formatDuration(r.duration), `${r.stops.length} tappe`].filter(Boolean);

function routesView() {
  const routeHasReel = (r) => reelsOfRoute(r.id).length > 0;
  const inMode = state.routes.filter((r) => r.mode === state.mode);
  const list = inMode.filter((r) => matchesReel(state.hasReel, routeHasReel(r)));
  render(`${heading('Percorsi', MODES[state.mode].toLowerCase())}
    ${inMode.length ? `<div class="chips" role="group" aria-label="Filtra per reel">${reelChips(inMode, routeHasReel, state.hasReel)}</div>` : ''}
    ${list.length ? `<ul class="routes">${list.map((r) => `<li><a href="#/percorso/${r.id}">
      <span class="arcade">${r.stops.slice(0, 3).map((id, i) => (i === 0 && reelsOfRoute(r.id)[0] ? arch(place(id).category, reelsOfRoute(r.id)[0], { badge: false }) : placeArch(place(id), reelsOf(id)[0], { badge: false }))).join('')}</span>
      <span><h3>${esc(r.name)}</h3><span class="small">${routeFacts(r).join(', ')}${reelsOfRoute(r.id).length ? ', con reel' : ''}</span></span></a></li>`).join('')}</ul>`
    : `<p class="empty">${inMode.length ? 'Nessun percorso con questo filtro.' : `Nessun percorso ${MODES[state.mode].toLowerCase()} per ora. Prova a cambiare mezzo in alto.`}</p>`}`);
  drawLine(map, null);
  const ids = [...new Set(list.flatMap((r) => r.stops))];
  showPins(ids.length ? ids : null);
  if (ids.length) fit(ids.map((id) => [place(id).lng, place(id).lat]));
}

const googleMaps = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=${state.mode === 'bike' ? 'bicycling' : 'walking'}`;

const reelButton = (reel, category) => `<button class="reel-btn" data-reel="${reel.id}" aria-label="Guarda il reel: ${esc(reel.title)}">
  <span class="frame">${arch(category, reel)}</span><small>${esc(reel.title)}</small></button>`;

function placeView(p) {
  const reels = reelsOf(p.id);
  const isFood = p.category === FOOD;
  render(`${isFood ? backLink('#/mangiare', 'Dove mangiare') : backLink()}
    ${targa(p.name, p.zone)}
    ${sponsorTag(p)}
    ${p.photo ? `<img class="photo" src="${photoUrl(p)}" alt="${esc(p.name)}">` : ''}
    <div class="actions">
      <button class="btn primary" data-go>${icon(state.mode)}Portami qui</button>
      <button class="btn" data-share aria-label="Condividi">${icon('share')}</button>
    </div>
    ${reels.length ? `<div class="reels">${reels.map((r) => reelButton(r, p.category)).join('')}</div>` : ''}
    <p class="body">${esc(p.description)}</p>
    ${reels.length || isFood ? '' : '<p class="empty">Il reel di questo posto non c’è ancora.</p>'}
    ${p.link ? `<a class="btn" href="${esc(p.link)}" target="_blank" rel="noopener${p.sponsored ? ' sponsored' : ''}">${isFood ? 'Sito e prenotazioni' : 'Sito ufficiale'}</a>` : ''}
    <a class="link" href="${googleMaps(p)}" target="_blank" rel="noopener">Apri in Google Maps</a>
    ${isFood ? '' : foodNearby([p], 1000, p.id)}`);
  drawLine(map, null);
  showPins(null, p.id);
  flyTo(p);
  view.querySelector('[data-go]').onclick = () => previewTrip([p], { back: () => placeView(p) });
}

function dropView(point) {
  const near = state.places.filter((p) => p.category !== FOOD).map((p) => ({ p, d: haversine(point, p) })).sort((a, b) => a.d - b.d).slice(0, 3);
  render(`${backLink()}
    ${targa('Il tuo punto', `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`)}
    <div class="actions"><button class="btn primary" data-go>${icon(state.mode)}Portami qui</button></div>
    <p class="small" style="margin:18px 0 10px">Nei dintorni</p>
    <ul class="grid">${near.map(({ p, d }) => `<li><a class="card" href="#/luogo/${p.id}"><span class="frame">${placeArch(p, reelsOf(p.id)[0])}</span><strong>${esc(p.name)}</strong><small>a ${formatDistance(d)}</small></a></li>`).join('')}</ul>
    ${foodNearby([point], 1000)}`);
  drawLine(map, null);
  showPins();
  showDrop(point);
  view.querySelector('[data-go]').onclick = () => previewTrip([{ ...point, name: 'Il tuo punto' }], { back: () => dropView(point) });
}

function routeView(r) {
  if (r.mode !== state.mode) setMode(r.mode, false);
  const stops = r.stops.map(place);
  render(`${backLink('#/percorsi', 'Percorsi')}
    ${targa(r.name)}
    <div class="facts">
      ${r.distance ? `<div><strong>${formatDistance(r.distance)}</strong><span>${MODES[r.mode].toLowerCase()}</span></div><div><strong>${formatDuration(r.duration)}</strong><span>senza soste</span></div>` : ''}
      <div><strong>${stops.length}</strong><span>tappe</span></div>
    </div>
    <div class="actions"><button class="btn primary" data-go>${icon(r.mode)}Inizia il percorso</button><button class="btn" data-share aria-label="Condividi">${icon('share')}</button></div>
    <p class="body">${esc(r.description)}</p>
    ${reelsOfRoute(r.id).length ? `<div class="reels">${reelsOfRoute(r.id).map((x) => reelButton(x, stops[0].category)).join('')}</div>` : ''}
    <ol class="stops">${stops.map((p) => `<li><a href="#/luogo/${p.id}">${placeArch(p, reelsOf(p.id)[0], { badge: false })}<span><strong>${esc(p.name)}</strong><span class="small">${reelsOf(p.id).length ? 'Con reel' : esc(p.zone)}</span></span></a></li>`).join('')}</ol>
    ${foodNearby(stops, 600)}`);
  const line = r.geometry ?? stops.map((p) => [p.lng, p.lat]);
  drawLine(map, line, COLORS[r.mode]);
  showPins(r.stops, null, true);
  fit(line);
  view.querySelector('[data-go]').onclick = () => previewTrip(stops, { back: () => routeView(r) });
}

/* ---------- trip preview: where from, how long ---------- */

const directions = (from, to) => api(`/api/directions?mode=${state.mode}&from=${from.lat},${from.lng}&to=${to.lat},${to.lng}`);

let previewToken = 0;
async function previewTrip(targets, { back }) {
  const token = ++previewToken;
  const target = targets[0];
  const title = targa(target.name, targets.length > 1 ? `Prima tappa di ${targets.length}` : target.zone);
  const bindBack = () => { view.querySelector('.back').onclick = (e) => { e.preventDefault(); previewToken++; back(); }; };
  render(`${backLink('#', 'Annulla')}${title}<p class="body" role="status">Cerco dove sei e la strada migliore…</p>`);
  bindBack();

  let from = null;
  let problem = null;
  try {
    from = await startWatching();
    if (!nearRome(from)) {
      problem = 'Sei lontano da Roma. Intanto puoi provare il tragitto in anteprima.';
      from = null;
    }
  } catch (err) {
    problem = err.message;
  }
  const simulated = !from;
  from ??= startNear(target);

  let leg;
  try {
    leg = await directions(from, target);
  } catch (err) {
    if (token !== previewToken) return;
    render(`${backLink('#', 'Annulla')}${title}<p class="empty">${esc(err.message)}</p>
      <div class="actions"><button class="btn primary" data-retry>Riprova</button><a class="btn" href="${googleMaps(target)}" target="_blank" rel="noopener">Google Maps</a></div>`);
    bindBack();
    view.querySelector('[data-retry]').onclick = () => previewTrip(targets, { back });
    return;
  }
  if (token !== previewToken) return;

  render(`${backLink('#', 'Annulla')}${title}
    ${problem ? `<p class="empty">${esc(problem)}</p>` : ''}
    <div class="facts"><div><strong>${formatDuration(leg.duration)}</strong><span>${MODES[state.mode].toLowerCase()}</span></div><div><strong>${formatDistance(leg.distance)}</strong><span>${simulated ? 'partenza di prova' : 'da dove sei'}</span></div></div>
    <div class="actions">
      ${simulated ? `<button class="btn primary" data-sim>${icon('play')}Guarda l’anteprima</button>` : `<button class="btn primary" data-start>${icon('arrow')}Parti</button><button class="btn" data-sim>Anteprima</button>`}
    </div>
    <a class="link" href="${googleMaps(target)}" target="_blank" rel="noopener">Apri in Google Maps</a>`);
  bindBack();
  drawLine(map, leg.geometry, COLORS[state.mode]);
  fit(leg.geometry);
  const begin = (sim) => () => startNav(targets, leg, sim);
  view.querySelector('[data-start]')?.addEventListener('click', begin(false));
  view.querySelector('[data-sim]').addEventListener('click', begin(true));
}

/** A believable starting point for previews: another place 0.4 km or more away. */
function startNear(target) {
  const other = state.places.filter((p) => haversine(p, target) > 400).sort((a, b) => haversine(a, target) - haversine(b, target))[0];
  return other ? { lat: other.lat, lng: other.lng } : { lat: target.lat - 0.005, lng: target.lng };
}

/* ---------- navigation ---------- */

let nav = null;
let voice = localStorage.getItem('voice') !== 'off';

function speak(text) {
  if (!voice || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'it-IT';
  speechSynthesis.speak(u);
}

async function startNav(targets, leg, simulated) {
  nav = { targets, index: 0, simulated, follow: true, offCount: 0, lastReroute: 0, realMe: state.me, arrived: false };
  document.body.classList.add('navigating');
  $('nav').hidden = false;
  map.setPadding({ top: 0, left: 0, right: 0, bottom: 0 });
  positionListeners.add(onPosition);
  keepAwake();
  beginLeg(leg);
}

function beginLeg(leg) {
  nav.leg = leg;
  nav.tracker = createTracker(leg);
  nav.arrived = false;
  nav.offCount = 0;
  nav.spoken = new Set();
  const target = nav.targets[nav.index];
  drawLine(map, leg.geometry, COLORS[state.mode]);
  showPins(nav.targets.map((t) => t.id).filter(Boolean), target.id, nav.targets.length > 1);
  if (nav.simulated) simulate();
  else if (state.me) onPosition(state.me);
}

function simulate() {
  const run = nav;
  const speed = state.mode === 'bike' ? 32 : 16; // metres per second: a fast-forward
  let along = 0;
  let last = performance.now();
  cancelAnimationFrame(run.frame);
  const tick = (now) => {
    if (nav !== run || run.arrived) return;
    if (now - last >= 100) {
      along = Math.min(run.tracker.total, along + (speed * Math.min(now - last, 500)) / 1000);
      last = now;
      setMe({ ...run.tracker.at(along), accuracy: 5 });
    }
    run.frame = requestAnimationFrame(tick);
  };
  run.frame = requestAnimationFrame(tick);
}

function onPosition(pos) {
  if (!nav || nav.arrived) return;
  const target = nav.targets[nav.index];
  const at = nav.tracker.locate(pos);

  if (haversine(pos, target) < 30 || (at.remaining < 20 && at.off < 35)) return arrive(target);

  if (at.off > Math.max(45, pos.accuracy ?? 0)) {
    if (++nav.offCount >= 3) reroute(pos, target);
  } else nav.offCount = 0;

  const { step, distance } = at;
  const text = stepText(step, target.name);
  $('nav-distance').textContent = formatDistance(distance);
  if ($('nav-text').textContent !== text) $('nav-text').textContent = text;
  $('nav-icon').innerHTML = step.type === 'arrive' ? icon('flag') : icon('arrow', `transform:rotate(${turnAngle(step)}deg)`);
  const call = announceAt(step, distance, state.mode, nav.spoken);
  if (call) speak(call === 'now' ? text : `Tra ${formatDistance(distance).replace(' m', ' metri').replace(' km', ' chilometri')}, ${text}`);

  const seconds = nav.leg.duration * (at.remaining / Math.max(1, nav.tracker.total));
  const eta = new Date(Date.now() + seconds * 1000).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  navBar(`<div class="nav-row"><p><strong>${formatDuration(seconds)}</strong><span class="small">${formatDistance(at.remaining)} a ${esc(target.name)}${nav.simulated ? ', anteprima' : `, arrivo ${eta}`}</span></p><button class="btn" data-end>Termina</button></div>`);

  if (nav.follow) {
    const bearing = Number.isFinite(pos.heading) ? pos.heading : at.bearing;
    const offset = isPhone() ? [0, innerHeight * 0.16] : [200, innerHeight * 0.16];
    map.easeTo({ center: [pos.lng, pos.lat], bearing, pitch: 50, zoom: 17, offset, duration: reduceMotion ? 0 : nav.simulated ? 240 : 900, easing: (t) => t });
  }
}

function navBar(html) {
  if (nav.bar === html) return; // keep buttons stable between fixes
  nav.bar = html;
  $('nav-bottom').innerHTML = html;
}

async function reroute(pos, target) {
  const run = nav;
  if (Date.now() - run.lastReroute < 12000) return;
  run.lastReroute = Date.now();
  try {
    const leg = await directions(pos, target);
    if (nav === run && !run.arrived) {
      speak('Ricalcolo il percorso.');
      beginLeg(leg);
    }
  } catch (err) {
    if (nav === run) toast(err.message);
  }
}

function arrive(target) {
  nav.arrived = true;
  nav.follow = true;
  $('nav-recenter').hidden = true;
  const reel = target.id ? reelsOf(target.id)[0] : null;
  const next = nav.targets[nav.index + 1];
  $('nav-icon').innerHTML = icon('flag');
  $('nav-distance').textContent = 'Sei arrivato';
  $('nav-text').textContent = target.name;
  speak(`Sei arrivato: ${target.name}.${reel ? ' Guarda il reel.' : ''}`);
  navigator.vibrate?.([120, 80, 120]);

  // Muted loop inside the arch as a teaser; the tap opens it with sound.
  const teaser = reel?.kind === 'file' && !reduceMotion
    ? `<span class="arch"><video src="media/${encodeURIComponent(reel.src)}" ${reel.poster ? `poster="${posterUrl(reel)}"` : ''} muted autoplay loop playsinline></video></span><span class="badge">${icon('play')}</span>`
    : placeArch(target, reel);
  navBar(`<div class="arrival">
      ${reel ? `<button class="reel-btn" data-reel="${reel.id}" aria-label="Guarda il reel: ${esc(reel.title)}">${teaser}</button>` : `<div>${target.id ? teaser : icon('pin')}</div>`}
      <div>
        <p class="small">${reel ? esc(reel.title) : target.id ? (target.category === FOOD ? 'Buon appetito!' : 'Il reel di questo posto non c’è ancora.') : 'Hai raggiunto il punto che hai scelto.'}</p>
        ${reel ? `<button class="btn gold" data-reel="${reel.id}">${icon('play')}Guarda il reel</button>` : ''}
        ${next ? `<button class="btn primary" data-next>Prossima: ${esc(next.name)}</button>` : ''}
        <button class="btn" data-end>${next ? 'Termina' : 'Fine'}</button>
        ${next || nav.simulated ? '' : '<button class="link" data-support>Ti è piaciuto? Dammi una spinta</button>'}
      </div></div>`);
  map.easeTo({ center: [target.lng, target.lat], zoom: 16.5, pitch: 0, bearing: 0, offset: isPhone() ? [0, -innerHeight * 0.1] : [200, 0], animate: !reduceMotion });
}

async function nextStop(button) {
  const run = nav;
  button.disabled = true;
  const from = run.simulated ? run.targets[run.index] : state.me;
  try {
    const leg = await directions(from, run.targets[run.index + 1]);
    if (nav !== run) return;
    run.index++;
    beginLeg(leg);
  } catch (err) {
    button.disabled = false;
    toast(err.message);
  }
}

function endNav() {
  const { simulated, realMe } = nav;
  cancelAnimationFrame(nav.frame);
  nav = null;
  positionListeners.delete(onPosition);
  window.speechSynthesis?.cancel();
  wakeLock?.release();
  wakeLock = null;
  document.body.classList.remove('navigating');
  $('nav').hidden = true;
  $('nav-recenter').hidden = true;
  if (simulated) {
    meMarker?.remove();
    meMarker = null;
    state.me = null;
    $('locate').classList.remove('on');
    if (realMe) setMe(realMe);
  }
  map.jumpTo({ pitch: 0, bearing: 0 });
  route();
}

let wakeLock = null;
async function keepAwake() {
  try {
    const lock = await navigator.wakeLock?.request('screen');
    if (nav) wakeLock = lock;
    else lock?.release();
  } catch { /* battery saver: the screen may turn off, navigation still works */ }
}

/* ---------- reel viewer ---------- */

const viewer = $('viewer');
let playing = null;

function openReel(id) {
  playing = state.reels.find((r) => r.id === Number(id));
  const p = place(playing.place_id);
  // A reel may belong to routes only: then it leads to the route instead of a point.
  const trip = p ? null : state.routes.find((r) => playing.route_ids.includes(r.id));
  const action = p ? `${icon(state.mode)}Portami qui` : `${icon(trip.mode)}Vedi il percorso`;
  $('stage').innerHTML = playerHtml(playing);
  $('viewer-bar').innerHTML = `<p><strong>${esc(playing.title)}</strong>${esc((p ?? trip).name)}</p>${nav ? '' : `<button class="btn gold" data-take>${action}</button>`}`;
  $('viewer-bar').querySelector('[data-take]')?.addEventListener('click', () => {
    viewer.close();
    if (trip) {
      location.hash = `#/percorso/${trip.id}`;
      return;
    }
    previewTrip([p], { back: () => placeView(p) });
    if (location.hash !== `#/luogo/${p.id}`) history.pushState(null, '', `#/luogo/${p.id}`);
    showPins(null, p.id);
  });
  $('viewer-prev').hidden = $('viewer-next').hidden = state.reels.length < 2 || !!nav;
  if (!viewer.open) viewer.showModal();
}
function stepReel(delta) {
  if (nav || state.reels.length < 2) return;
  const i = state.reels.indexOf(playing);
  openReel(state.reels[(i + delta + state.reels.length) % state.reels.length].id);
}

/* ---------- router and events ---------- */

function route() {
  if (nav) return;
  previewToken++;
  showDrop(null);
  const [, name, id] = location.hash.split('/');
  const found = name === 'luogo' ? place(id) : name === 'percorso' ? state.routes.find((r) => r.id === Number(id)) : null;
  if (name === 'luogo' && found) placeView(found);
  else if (name === 'percorso' && found) routeView(found);
  else if (name === 'percorsi') routesView();
  else if (name === 'mangiare') foodView();
  else if (name === 'spinta') supportView();
  else if (name === 'punto' && state.drop) dropView(state.drop);
  else homeView();
  const food = name === 'mangiare' || found?.category === FOOD;
  setSection(name === 'spinta' ? 'support' : food ? 'food' : name === 'percorsi' || name === 'percorso' ? 'routes' : 'places');
}

function setMode(mode, refresh = true) {
  state.mode = mode;
  localStorage.setItem('mode', mode);
  document.body.dataset.mode = mode;
  document.querySelector('meta[name=theme-color]').content = COLORS[mode];
  for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.mode === mode);
  if (!refresh) return;
  if (location.hash.startsWith('#/percorso/')) location.hash = '#/percorsi';
  else route();
}

function setTall(tall) {
  panel.classList.toggle('tall', tall);
  $('grip').setAttribute('aria-expanded', tall);
  $('grip').setAttribute('aria-label', tall ? 'Riduci il pannello' : 'Espandi il pannello');
}

function bindEvents() {
  bindDock();
  $('modes').innerHTML = Object.entries(MODES).map(([key, label]) => `<button data-mode="${key}">${icon(key)}${label}</button>`).join('');
  $('modes').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) setMode(b.dataset.mode);
  });
  $('locate').innerHTML = icon('locate');
  $('viewer-close').innerHTML = icon('close');
  $('viewer-prev').innerHTML = icon('up');
  $('viewer-next').innerHTML = icon('down');

  view.addEventListener('click', async (e) => {
    const chip = e.target.closest('[data-category]');
    const reel = e.target.closest('[data-reel]');
    const has = e.target.closest('[data-has-reel]');
    if (has) {
      state.hasReel = state.hasReel === has.dataset.hasReel ? null : has.dataset.hasReel;
      route();
    } else if (chip) {
      state.category = chip.dataset.category || null;
      homeView();
    } else if (reel) openReel(reel.dataset.reel);
    else if (e.target.closest('[data-share]')) {
      try {
        if (navigator.share) await navigator.share({ title: document.title, url: location.href });
        else {
          await navigator.clipboard.writeText(location.href);
          toast('Link copiato.');
        }
      } catch (err) {
        if (err.name !== 'AbortError') toast('Non riesco a condividere da questo browser.');
      }
    }
  });

  $('locate').addEventListener('click', async () => {
    try {
      const me = await startWatching();
      flyTo(me);
      if (['', '#/', '#/mangiare'].includes(location.hash)) route();
    } catch (err) {
      toast(err.message);
    }
  });

  const header = panel.querySelector('.masthead');
  let startY = null;
  header.addEventListener('touchstart', (e) => { startY = e.touches[0].clientY; }, { passive: true });
  header.addEventListener('touchend', (e) => {
    const dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dy) > 25) setTall(dy < 0);
  });
  $('grip').addEventListener('click', () => setTall(!panel.classList.contains('tall')));

  $('nav').addEventListener('click', (e) => {
    const reel = e.target.closest('[data-reel]');
    const next = e.target.closest('[data-next]');
    if (reel) openReel(reel.dataset.reel);
    else if (next) nextStop(next);
    else if (e.target.closest('[data-support]')) {
      endNav();
      location.hash = '#/spinta';
    }
    else if (e.target.closest('[data-end]')) endNav();
  });
  const voiceButton = () => {
    $('nav-voice').innerHTML = icon(voice ? 'sound' : 'mute');
    $('nav-voice').setAttribute('aria-label', voice ? 'Disattiva la voce' : 'Attiva la voce');
  };
  voiceButton();
  $('nav-voice').addEventListener('click', () => {
    voice = !voice;
    localStorage.setItem('voice', voice ? 'on' : 'off');
    if (!voice) window.speechSynthesis?.cancel();
    voiceButton();
  });
  $('nav-recenter').addEventListener('click', () => {
    nav.follow = true;
    $('nav-recenter').hidden = true;
    if (state.me) onPosition(state.me);
  });

  $('viewer-close').addEventListener('click', () => viewer.close());
  $('viewer-prev').addEventListener('click', () => stepReel(-1));
  $('viewer-next').addEventListener('click', () => stepReel(1));
  viewer.addEventListener('close', () => { $('stage').innerHTML = ''; });
  viewer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') stepReel(1);
    if (e.key === 'ArrowUp') stepReel(-1);
  });
  let swipeY = null;
  viewer.addEventListener('touchstart', (e) => { swipeY = e.touches[0].clientY; }, { passive: true });
  viewer.addEventListener('touchend', (e) => {
    const dy = e.changedTouches[0].clientY - swipeY;
    if (Math.abs(dy) > 70) stepReel(dy < 0 ? 1 : -1);
  });

  document.addEventListener('visibilitychange', () => {
    if (nav && document.visibilityState === 'visible') keepAwake();
  });
  addEventListener('hashchange', () => {
    setTall(false);
    route();
  });
}

function bindMap() {
  map.on('click', (e) => {
    if (nav) return;
    state.drop = { lat: e.lngLat.lat, lng: e.lngLat.lng };
    if (location.hash === '#/punto') route();
    else location.hash = '#/punto';
  });
  map.on('dragstart', () => {
    if (!nav || nav.arrived) return;
    nav.follow = false;
    $('nav-recenter').hidden = false;
  });
  const far = () => map.getContainer().classList.toggle('far', map.getZoom() < 13.6);
  map.on('zoom', far);
  far();
}

async function init() {
  bindEvents();
  render('<p class="body" role="status">Carico la mappa…</p>');
  const [mapResult, dataResult] = await Promise.allSettled([createMap('map'), api('/api/data')]);
  if (mapResult.status === 'rejected' || dataResult.status === 'rejected') {
    render('<p class="empty">Non riesco a caricare la mappa. Controlla la connessione.</p><button class="btn primary">Riprova</button>');
    view.querySelector('button').onclick = () => location.reload();
    return;
  }
  map = mapResult.value;
  Object.assign(state, dataResult.value);
  buildPins();
  bindMap();
  setMode(state.mode, false);
  route();
  if (!location.hash.startsWith('#/luogo') && !location.hash.startsWith('#/percorso/') && state.places.length) {
    fit(state.places.filter((p) => haversine(p, { lng: ROME[0], lat: ROME[1] }) < 3200).map((p) => [p.lng, p.lat]));
  }
  // Only when already allowed: never prompt on page load.
  const permission = await navigator.permissions?.query({ name: 'geolocation' }).catch(() => null);
  if (permission?.state === 'granted') {
    startWatching().then(() => { if (['', '#/', '#/mangiare'].includes(location.hash)) route(); }, () => {});
  }
}
init();
