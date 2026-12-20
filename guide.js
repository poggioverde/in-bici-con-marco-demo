// Turn-by-turn logic. No DOM and no imports, so node --test can run it.

const M_PER_DEG = 111320;

/** Follows a position along a route returned by /api/directions. */
export function createTracker({ geometry, steps }) {
  const k = Math.cos((geometry[0][1] * Math.PI) / 180);
  const pts = geometry.map(([lng, lat]) => [lng * k * M_PER_DEG, lat * M_PER_DEG]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum.at(-1);

  // OSRM's step distances and ours differ slightly: scale to keep maneuvers aligned.
  const sum = steps.reduce((s, x) => s + x.distance, 0) || 1;
  let acc = 0;
  const maneuvers = steps.map((s) => {
    const m = { ...s, along: (acc / sum) * total };
    acc += s.distance;
    return m;
  });

  const bearing = (i) => {
    const a = pts[i];
    const b = pts[Math.min(i + 1, pts.length - 1)];
    return ((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 360) % 360;
  };
  let last = 0;

  return {
    total,
    at(along) {
      let i = cum.findIndex((c) => c > along) - 1;
      if (i < 0) i = Math.max(0, pts.length - 2);
      const t = Math.min(1, Math.max(0, (along - cum[i]) / (cum[i + 1] - cum[i] || 1)));
      const [a, b] = [geometry[i], geometry[i + 1] ?? geometry[i]];
      return { lng: a[0] + (b[0] - a[0]) * t, lat: a[1] + (b[1] - a[1]) * t, heading: bearing(i) };
    },
    locate({ lat, lng }) {
      const x = lng * k * M_PER_DEG;
      const y = lat * M_PER_DEG;
      let best = { score: Infinity };
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i];
        const dx = pts[i + 1][0] - ax;
        const dy = pts[i + 1][1] - ay;
        const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        const off = Math.hypot(x - ax - dx * t, y - ay - dy * t);
        const along = cum[i] + t * (cum[i + 1] - cum[i]);
        // Where the route passes twice on the same street, prefer the pass closest to our progress.
        const score = off + Math.abs(along - last) * 0.02;
        if (score < best.score) best = { score, off, along, i };
      }
      const along = best.along ?? 0;
      last = along;
      const step = maneuvers.find((m) => m.along > along + 4) ?? maneuvers.at(-1);
      return { along, off: best.off ?? 0, remaining: total - along, step, distance: Math.max(0, step.along - along), bearing: bearing(best.i ?? 0) };
    },
  };
}

const TURNS = {
  left: 'Svolta a sinistra', right: 'Svolta a destra',
  'slight left': 'Tieni la sinistra', 'slight right': 'Tieni la destra',
  'sharp left': 'Svolta stretto a sinistra', 'sharp right': 'Svolta stretto a destra',
  uturn: 'Torna indietro', straight: 'Prosegui dritto',
};
const ORDINALS = ['', 'prima', 'seconda', 'terza', 'quarta', 'quinta', 'sesta'];

export function stepText(step, destination) {
  const on = step.name ? ` su ${step.name}` : '';
  if (step.type === 'arrive') return `Arrivo a ${destination}`;
  if (step.type === 'roundabout' || step.type === 'rotary') {
    return ORDINALS[step.exit] ? `Alla rotonda prendi la ${ORDINALS[step.exit]} uscita${on}` : `Attraversa la rotonda${on}`;
  }
  return (TURNS[step.modifier] ?? 'Prosegui') + on;
}

const ANGLES = { left: -90, right: 90, 'slight left': -40, 'slight right': 40, 'sharp left': -135, 'sharp right': 135, uturn: 180 };
export const turnAngle = (step) => ANGLES[step.modifier] ?? 0;

/** Each maneuver is spoken twice: once in advance, once on the spot. */
export function announceAt(step, distance, mode, spoken) {
  const [early, now] = mode === 'bike' ? [150, 35] : [70, 18];
  const say = (kind) => {
    const key = `${step.along}:${kind}`;
    if (spoken.has(key)) return null;
    spoken.add(key);
    return kind;
  };
  if (distance <= now) return say('now');
  if (distance <= early) return say('early');
  return null;
}
