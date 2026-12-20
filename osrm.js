// OSRM requests, shared by the server and by the static demo. No imports.

export const osrmUrl = (base, mode, points) => {
  const path = points.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(';');
  return `${base}/routed-${mode}/route/v1/driving/${path}?overview=full&geometries=geojson&steps=true`;
};

export function parseRoute(body) {
  if (body.code !== 'Ok') throw new Error(`OSRM: ${body.code}`);
  const r = body.routes[0];
  return {
    distance: r.distance,
    duration: r.duration,
    geometry: r.geometry.coordinates,
    steps: r.legs.flatMap((l) => l.steps).map((s) => ({
      type: s.maneuver.type,
      modifier: s.maneuver.modifier ?? null,
      exit: s.maneuver.exit ?? null,
      name: s.name || s.ref || '',
      distance: s.distance,
    })),
  };
}
