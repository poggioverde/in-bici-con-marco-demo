// Replaces public/api.js in the static demo: no server, so data comes from a
// snapshot and directions straight from the public routing service.
import { osrmUrl, parseRoute } from './osrm.js';

async function getJson(url, message) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } catch {
    throw new Error(message);
  }
}

export async function api(url) {
  if (url === '/api/data') return getJson('data.json', 'Connessione assente. Controlla la rete e riprova.');
  const { searchParams: q } = new URL(url, location.href);
  const points = [q.get('from'), q.get('to')].map((v) => {
    const [lat, lng] = v.split(',').map(Number);
    return { lat, lng };
  });
  const message = 'Il servizio percorsi non risponde. Riprova tra poco.';
  const body = await getJson(osrmUrl('https://routing.openstreetmap.de', q.get('mode'), points), message);
  try {
    return parseRoute(body);
  } catch {
    throw new Error(message);
  }
}
