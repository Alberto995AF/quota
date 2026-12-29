// Ripetitore per Quota (Cloudflare Workers): legge le fonti pubbliche e le rende leggibili alla pagina.
//   /voli?lat=..&lon=..   aerei entro 250 miglia nautiche, da adsb.fi (uso personale, non commerciale)
//   /traccia/<hex>        percorso del volo in corso, da OpenSky Network
const SITES = [/^https:\/\/alberto995af\.github\.io$/, /^http:\/\/localhost:\d+$/];
const memory = new Map();

// Chi guarda la stessa zona condivide una sola richiesta alla fonte.
async function cached(url, seconds) {
  const now = Date.now(), old = memory.get(url);
  if (old && old.until > now) return old.answer;
  const answer = fetch(url, { headers: { 'user-agent': 'Quota/1.0 (+https://github.com/Alberto995AF/quota)' }, signal: AbortSignal.timeout(9000) })
    .then(async r => ({ status: r.status, body: r.ok ? await r.text() : '{"errore":"fonte non disponibile"}' }))
    .catch(() => ({ status: 502, body: '{"errore":"fonte non raggiungibile"}' }));
  if (memory.size > 60) for (const [k, v] of memory) if (v.until <= now) memory.delete(k);
  memory.set(url, { until: now + seconds * 1000, answer });
  const done = await answer;
  // Dopo un rifiuto la fonte va lasciata respirare.
  if (done.status !== 200) memory.set(url, { until: Date.now() + 20000, answer });
  return done;
}

export default {
  async fetch(req) {
    const u = new URL(req.url), origin = req.headers.get('origin') || '';
    const head = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Origin' };
    const say = (status, body) => new Response(body, { status, headers: head });
    if (!SITES.some(s => s.test(origin))) return say(403, '{"errore":"sito non ammesso"}');
    head['access-control-allow-origin'] = origin;
    if (req.method !== 'GET') return say(405, '{"errore":"metodo non ammesso"}');
    if (u.pathname === '/voli') {
      const p = u.searchParams, lat = parseFloat(p.get('lat')), lon = parseFloat(p.get('lon'));
      if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return say(400, '{"errore":"coordinate non valide"}');
      const r = await cached(`https://opendata.adsb.fi/api/v3/lat/${Math.round(lat)}/lon/${Math.round(lon)}/dist/250`, 5);
      return say(r.status, r.body);
    }
    const hex = u.pathname.match(/^\/traccia\/([0-9a-f]{6})$/)?.[1];
    if (hex) { const r = await cached(`https://opensky-network.org/api/tracks/all?icao24=${hex}&time=0`, 120); return say(r.status, r.body); }
    return say(404, '{"errore":"non trovato"}');
  },
};
