import * as maplibregl from './vendor/maplibre/maplibre-gl.mjs';

export { api } from './api.js';
export { maplibregl };
export const ROME = [12.4835, 41.8955];
export const MODES = { bike: 'In bici', foot: 'A piedi' };
export const CATEGORIES = {
  monumento: 'Monumenti', piazza: 'Piazze', fontana: 'Fontane',
  panorama: 'Panorami', natura: 'Natura', segreto: 'Segreti', mangiare: 'Dove mangiare',
};
export const FOOD = 'mangiare';
export const SOCIALS = [
  { key: 'instagram', name: 'Instagram', url: 'https://www.instagram.com/in_bici_con_marco/' },
  { key: 'facebook', name: 'Facebook', url: 'https://www.facebook.com/share/1edkjNrBy1/' },
  { key: 'tiktok', name: 'TikTok', url: 'https://www.tiktok.com/@in.bici.con.marco' },
  { key: 'youtube', name: 'YouTube', url: 'https://www.youtube.com/@in_bici_con_marco' },
];

/* ---------- html helpers ---------- */

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

const ICONS = {
  foot: '<circle cx="13" cy="4" r="1.8"/><path d="m7 21 3-6 .8-5.5L8 11.5V15M10.8 9.5l3.2-1 1.5 3 2.5 1M11 14.5l3 2.5 1 4"/>',
  bike: '<circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="m5.5 16.5 4-7h6l3 7M9.5 9.5l3.5 7 3-7M14.5 6h2l1 3.5M8 9.5h3"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke-linejoin="round"/>',
  back: '<path d="m14.5 5-7 7 7 7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  locate: '<circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  arrow: '<path d="M12 20V5M5.5 11.5 12 5l6.5 6.5"/>',
  flag: '<path d="M6 21V4h12l-2.5 4L18 12H6"/>',
  sound: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5zM16 10l4 4M20 10l-4 4"/>',
  share: '<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 13v7h14v-7"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  pin: '<path d="M6 21V10a6 6 0 0 1 12 0v11z"/><circle cx="12" cy="11" r="2"/>',
  map: '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  route: '<circle cx="6" cy="18.5" r="2.5"/><circle cx="18" cy="5.5" r="2.5"/><path d="M8.5 18.5H15a3.25 3.25 0 0 0 0-6.5H9a3.25 3.25 0 0 1 0-6.5h6.5"/>',
  food: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-2.2-3-5.5S15.5 3 17 3z"/>',
  heart: '<path d="M12 20s-8-4.7-8-10.5A4.5 4.5 0 0 1 12 6.8a4.5 4.5 0 0 1 8 2.7C20 15.3 12 20 12 20z"/>',
  paypal: '<path fill="currentColor" stroke="none" d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.968.382-1.05.9l-1.12 7.106zm14.146-14.42a3.35 3.35 0 0 0-.607-.541c-.013.076-.026.175-.041.254-.93 4.778-4.005 7.201-9.138 7.201h-2.19a.563.563 0 0 0-.556.479l-1.187 7.527h-.506l-.24 1.516a.56.56 0 0 0 .554.647h3.882c.46 0 .85-.334.922-.788.06-.26.76-4.852.816-5.09a.932.932 0 0 1 .923-.788h.58c3.76 0 6.705-1.528 7.565-5.946.36-1.847.174-3.388-.777-4.471z"/>',
  facebook: '<path fill="currentColor" stroke="none" d="M14 8h3V4h-3c-3 0-5 2-5 5v2H6v4h3v9h4v-9h3l1-4h-4V9c0-.6.4-1 1-1z"/>',
  tiktok: '<path fill="currentColor" stroke="none" d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/>',
  youtube: '<path fill="currentColor" stroke="none" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="16.7" cy="7.3" r=".6" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};
export const icon = (name, style = '') =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" ${style && `style="${style}"`}>${ICONS[name]}</svg>`;

/* ---------- the arch: every reel, pin and cover sits in one ---------- */

const pine = (x, y, s, c) => `<path d="M${x} 140V${y}" stroke="#5b3a29" stroke-width="${3 * s}"/><ellipse cx="${x}" cy="${y}" rx="${17 * s}" ry="${8 * s}" fill="${c}"/><ellipse cx="${x - 6 * s}" cy="${y - 5 * s}" rx="${11 * s}" ry="${6 * s}" fill="${c}"/>`;
const arches = (y, n, w, h) => Array.from({ length: n }, (_, i) => {
  const x = 8 + i * (74 / n) + (74 / n - w) / 2;
  return `<path d="M${x} ${y}v-${h - w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w / 2}z"/>`;
}).join('');
const dome = (x, y, s, c) => `<g fill="${c}" transform="translate(${x} ${y}) scale(${s})"><path d="M-20 0a20 24 0 0 1 40 0z"/><rect x="-3" y="-32" width="6" height="10"/><rect x="-.8" y="-39" width="1.6" height="8"/><rect x="-23" y="0" width="46" height="4"/><rect x="-19" y="4" width="38" height="70"/></g>`;

const SCENES = {
  monumento: `<rect width="90" height="140" fill="#f2b632"/><circle cx="62" cy="38" r="12" fill="#fbe3a2"/><path d="M8 140V62l30-6v10l44 10v64z" fill="#b5522f"/><g fill="#5f1c25">${arches(96, 5, 9, 15)}${arches(118, 5, 9, 15)}${arches(140, 5, 9, 15)}</g><path d="M8 100h74M8 78h74M8 122h74" stroke="#d9774e" stroke-width="2"/>`,
  piazza: `<rect width="90" height="140" fill="#a9d3de"/><path d="M0 88h24V74h16v66H0zM52 140V80h14v-8h24v68z" fill="#d98a5b"/><path d="M41 112 43 40l3-7 3 7 2 72z" fill="#f6efe2"/><rect x="36" y="112" width="20" height="10" fill="#e4d8c2"/><path d="M0 122h90v18H0z" fill="#8c1d34"/><path d="M6 96h5v9H6zM15 96h5v9h-5zM70 90h5v9h-5zM80 90h5v9h-5z" fill="#6d3a24"/>`,
  fontana: `<rect width="90" height="140" fill="#14606e"/><path d="M45 48c-18-14-26 8-25 48M45 48c18-14 26 8 25 48M45 48V96" fill="none" stroke="#c8eef0" stroke-width="3.5" stroke-linecap="round"/><path d="M45 48c-9-8-13 8-13 46M45 48c9-8 13 8 13 46" fill="none" stroke="#7fc9cf" stroke-width="2.5"/><path d="M8 96h74c-2 14-14 20-26 20v24H34v-24C22 116 10 110 8 96z" fill="#f3eee4"/><path d="M8 96h74" stroke="#cfc6b4" stroke-width="4"/>`,
  panorama: `<rect width="90" height="140" fill="#e8633f"/><circle cx="45" cy="70" r="25" fill="#f9c54e"/>${dome(58, 92, .95, '#6b1830')}${dome(20, 108, .55, '#8c1d34')}<path d="M0 124h90v16H0z" fill="#3f0f20"/>`,
  natura: `<rect width="90" height="140" fill="#cfe6c4"/><path d="M0 108q30-16 90-4v36H0z" fill="#6da35d"/><g fill="#c97f55"><path d="M0 92h90v6H0z"/><path d="M4 98h8v20H4zM30 98h8v18h-8zM56 98h8v16h-8zM82 98h8v16h-8z"/></g>${pine(24, 62, 1.1, '#1d6b4f')}${pine(66, 46, 1.35, '#14523c')}`,
  mangiare: `<rect width="90" height="140" fill="#f3a48b"/><path d="M0 92h90v48H0z" fill="#fff"/><path d="M0 92h15v16H0zM30 92h15v16H30zM60 92h15v16H60zM15 108h15v16H15zM45 108h15v16H45zM75 108h15v16H75zM0 124h15v16H0zM30 124h15v16H30zM60 124h15v16H60z" fill="#b3263c"/><ellipse cx="45" cy="98" rx="37" ry="11" fill="#d9dede"/><ellipse cx="45" cy="95" rx="37" ry="11" fill="#fbfcfb"/><path d="M20 93c0-20 12-28 25-28s25 8 25 28c-8 6-42 6-50 0z" fill="#f5bd3d"/><path d="M24 90c8-16 30-18 40-4M28 80c10-10 26-8 36 6M24 92c12-8 30-8 42 0M36 70c12 0 22 8 24 20" fill="none" stroke="#c98a1c" stroke-width="2"/><circle cx="38" cy="70" r="5" fill="#b3263c"/><circle cx="52" cy="72" r="4" fill="#b3263c"/><path d="M45 66c-2-8 4-13 11-13 0 8-4 12-11 13z" fill="#17603f"/><path d="M72 60V22M66 22v12q0 6 6 6t6-6V22" fill="none" stroke="#1c202b" stroke-width="3" stroke-linecap="round"/>`,
  segreto: `<rect width="90" height="140" fill="#1b3a34"/><path d="M14 140V60M76 140V60M45 0v30" stroke="#2c564d" stroke-width="3"/><clipPath id="k"><path d="M45 48a17 17 0 0 1 9 31l6 39H30l6-39a17 17 0 0 1 9-31z"/></clipPath><g clip-path="url(#k)"><rect width="90" height="140" fill="#f7d98a"/>${dome(45, 92, .42, '#8c1d34')}<path d="M28 108q17-10 34 0v12H28z" fill="#4d8a53"/></g>`,
};

export const posterUrl = (reel) => (reel?.poster ? `media/${encodeURIComponent(reel.poster)}` : null);

export const photoUrl = (place) => (place?.photo ? `media/${encodeURIComponent(place.photo)}` : null);
export function arch(category, reel, { badge = !!reel, photo = null } = {}) {
  const poster = photo ?? posterUrl(reel);
  const art = poster
    ? `<img src="${poster}" alt="" loading="lazy">`
    : `<svg viewBox="0 0 90 140" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${SCENES[category] ?? SCENES.monumento}</svg>`;
  return `<span class="arch">${art}</span>${badge ? `<span class="badge">${icon('play')}</span>` : ''}`;
}

/** "With / without reel" chips. `current` is 'yes', 'no' or null; pressing the active one clears it. */
export function reelChips(items, hasReel, current) {
  const yes = items.filter(hasReel).length;
  const chip = (key, label, n) => `<button data-has-reel="${key}" aria-pressed="${current === key}">${label} <span class="count">${n}</span></button>`;
  return chip('yes', `${icon('play')}Con reel`, yes) + chip('no', 'Senza reel', items.length - yes);
}
export const matchesReel = (current, has) => !current || (current === 'yes') === has;

/** Payment choices for a support link. PayPal.Me takes the amount in the address; other services ask for it. */
export function supportOptions(link) {
  const paypal = /^https:\/\/(?:www\.)?paypal\.(?:me|com\/paypalme)\/([\w.-]+)\/?$/i.exec(link);
  if (!paypal) return [{ label: 'Dammi una spinta', note: new URL(link).hostname.replace(/^www\./, ''), url: link }];
  const url = (amount) => `https://www.paypal.com/paypalme/${paypal[1]}${amount ? `/${amount}EUR` : ''}`;
  return [
    { label: '2 €', note: 'Un caffè al bar', url: url(2) },
    { label: '5 €', note: 'Una camera d’aria', url: url(5) },
    { label: '10 €', note: 'Una carbonara', url: url(10) },
    { label: 'Scegli tu con PayPal', note: `paypal.me/${paypal[1]}`, url: url(), paypal: true },
  ];
}

/** A place's own photo comes first, then its reel's cover, then the illustration. */
export const placeArch = (place, reel, options) => arch(place.category, reel, { ...options, photo: photoUrl(place) });

export const targa = (name, zone, tag = 'h2') =>
  `<div class="targa"><${tag}>${esc(name)}</${tag}>${zone ? `<p>${esc(zone)}</p>` : ''}</div>`;

/* ---------- geo ---------- */

const R = 6371000;
const rad = Math.PI / 180;
export function haversine(a, b) {
  const s = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
export const formatDistance = (m) => (m < 950
  ? `${Math.max(10, Math.round(m / 10) * 10)} m`
  : `${(m / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1 })} km`);
export function formatDuration(s) {
  const min = Math.max(1, Math.round(s / 60));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`;
}

/* ---------- map ---------- */

const PAINT = {
  background: ['background-color', '#eceff0'],
  park: ['fill-color', '#c3dfb4'],
  landcover_wood: ['fill-color', '#b2d3a2'],
  water: ['fill-color', '#93c9d8'],
  waterway: ['line-color', '#93c9d8'],
  building: ['fill-color', '#dde0e0'],
  landuse_residential: ['fill-color', '#e6e9ea'],
  highway_path: ['line-color', '#b9a98f'],
  highway_minor: ['line-color', '#ffffff'],
};

export async function createMap(container, options = {}) {
  const res = await fetch('https://tiles.openfreemap.org/styles/positron');
  if (!res.ok) throw new Error('map style');
  const style = await res.json();
  style.layers = style.layers.filter((l) => l.id !== 'water_name_point_label'); // every small fountain, in English
  for (const layer of style.layers) {
    const p = PAINT[layer.id];
    if (p) layer.paint = { ...layer.paint, [p[0]]: p[1] };
    if (layer.id === 'landcover_wood') layer.paint['fill-opacity'] = 0.7;
    if (layer['source-layer'] === 'place') layer.layout = { ...layer.layout, 'text-field': ['coalesce', ['get', 'name:it'], ['get', 'name']] };
    if (layer.type === 'symbol' && layer['source-layer'] === 'transportation_name' && !layer.id.includes('shield')) {
      layer.paint = { ...layer.paint, 'text-color': '#4a5160' };
    }
  }
  const map = new maplibregl.Map({
    container, style, center: ROME, zoom: 12.6, maxZoom: 19, minZoom: 9,
    attributionControl: false, ...options,
  });
  map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: 'Percorsi: OSRM / FOSSGIS' }));
  await new Promise((resolve) => map.once('style.load', resolve));
  if (innerWidth < 800) {
    map.once('idle', () => map.getContainer().querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'));
  }
  const firstLabel = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
  const empty = { type: 'FeatureCollection', features: [] };
  map.addSource('route', { type: 'geojson', data: empty });
  const layout = { 'line-cap': 'round', 'line-join': 'round' };
  map.addLayer({ id: 'route-case', type: 'line', source: 'route', layout, paint: { 'line-color': '#fff', 'line-width': 10 } }, firstLabel);
  map.addLayer({ id: 'route-line', type: 'line', source: 'route', layout, paint: { 'line-color': '#8c1d34', 'line-width': 5.5 } }, firstLabel);
  return map;
}

export function drawLine(map, coordinates, color = '#8c1d34') {
  map.getSource('route').setData({
    type: 'FeatureCollection',
    features: coordinates?.length ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } }] : [],
  });
  map.setPaintProperty('route-line', 'line-color', color);
}

export function boundsOf(coordinates) {
  const b = new maplibregl.LngLatBounds();
  coordinates.forEach((c) => b.extend(c));
  return b;
}

/* ---------- messages ---------- */

let toastTimer;
export function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 4500);
}

/* ---------- reel player ---------- */

const EMBEDS = {
  youtube: (id) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`,
  instagram: (id) => `https://www.instagram.com/reel/${id}/embed/`,
  tiktok: (id) => `https://www.tiktok.com/player/v1/${id}?autoplay=1&rel=0`,
};
export function playerHtml(reel) {
  if (reel.kind === 'file') {
    const poster = posterUrl(reel);
    return `<video src="media/${encodeURIComponent(reel.src)}" ${poster ? `poster="${poster}"` : ''} controls autoplay loop playsinline></video>`;
  }
  return `<iframe src="${EMBEDS[reel.kind](encodeURIComponent(reel.src))}" title="${esc(reel.title)}" allow="autoplay; fullscreen; encrypted-media" allowfullscreen></iframe>`;
}
