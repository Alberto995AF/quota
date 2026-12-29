// Crea sito/voli.json: traffico mondiale di OpenSky, militari di adsb.lol, modelli dell'archivio Mictronics/tar1090.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

const get = async (url, ms) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(`${new URL(url).host} ha risposto ${res.status}`);
  return res;
};

async function archive() {
  const file = new URL('.cache/aircraft.csv.gz', import.meta.url);
  let gz;
  try { gz = await readFile(file); } catch {
    gz = Buffer.from(await (await get('https://github.com/wiedehopf/tar1090-db/raw/csv/aircraft.csv.gz', 60_000)).arrayBuffer());
    await mkdir(new URL('.cache/', import.meta.url), { recursive: true });
    await writeFile(file, gz);
  }
  return gunzipSync(gz).toString('utf8');
}

const [text, { time, states }, mil] = await Promise.all([
  archive(),
  get('https://opensky-network.org/api/states/all', 60_000).then(r => r.json()),
  get('https://api.adsb.lol/v2/mil', 20_000).then(r => r.json()).catch(e => (console.warn('Militari di adsb.lol assenti:', e.message), { ac: [] })),
]);

const n = (x, k = 1, d = 0) => x == null ? null : +(x * k).toFixed(d);
const rows = new Map();
for (const a of states ?? []) if (a[5] != null && a[6] != null && time - (a[3] ?? a[4]) < 300) rows.set(a[0], [
  a[0], (a[1] ?? '').trim(), a[2] ?? '', n(a[5], 1, 3), n(a[6], 1, 3),
  a[8] ? 0 : n(a[7] ?? a[13], 3.28084), n(a[9], 1.94384), n(a[10]), n(a[11], 196.85), a[14] ?? '', a[8] ? 1 : 0, '', '', 0]);
if (rows.size < 500) throw new Error(`Solo ${rows.size} aerei: aggiornamento annullato`);

let added = 0;
for (const a of mil.ac ?? []) {
  if (a.lat == null || a.lon == null || (a.seen_pos ?? 0) > 120 || !/^[0-9a-f]{6}$/.test(a.hex)) continue;
  if (!rows.has(a.hex)) {
    const ground = a.alt_baro === 'ground';
    rows.set(a.hex, [a.hex, (a.flight ?? '').trim(), '', n(a.lon, 1, 3), n(a.lat, 1, 3), ground ? 0 : n(a.alt_baro ?? a.alt_geom),
      n(a.gs), n(a.track ?? a.true_heading), n(a.baro_rate ?? a.geom_rate), a.squawk ?? '', ground ? 1 : 0, a.r ?? '', a.t ?? '', 1]);
    added++;
  } else rows.get(a.hex)[13] = 1;
}

// Colonne: codice; matricola; tipo; indicatori (il primo segna i militari); descrizione.
const names = {};
for (const line of text.split('\n')) {
  const [hex, reg, type, flags = '', desc = ''] = line.split(';');
  const row = rows.get(hex.toLowerCase());
  if (!row) continue;
  // Terzo e quarto indicatore: aerei il cui proprietario ha chiesto riservatezza, quindi niente matricola.
  if (!/^..(1|.1)/.test(flags)) row[11] ||= reg;
  row[12] ||= type;
  if (flags[0] === '1') row[13] = 1;
  if (type && desc) ((names[type] ??= {})[desc] ??= 0, names[type][desc]++);
}
const models = Object.fromEntries(Object.entries(names).map(([t, d]) => [t, Object.entries(d).sort((a, b) => b[1] - a[1])[0][0]]));

// Mezzi aeroportuali e torri trasmettono anch'essi, ma non sono aerei.
const list = [...rows.values()].filter(r => !['GND', 'SERV', 'TWR'].includes(r[12]));
const typed = list.filter(r => r[12]).length, military = list.filter(r => r[13]).length;
if (typed < list.length / 2) throw new Error(`Modello noto solo per ${typed} aerei: aggiornamento annullato`);
// La prima riga contiene l'orario e i nomi dei modelli.
await writeFile(new URL('sito/voli.json', import.meta.url), '[\n' + [[time, models], ...list].map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(new Date(time * 1000).toISOString(), `${list.length} aerei, ${typed} con modello, ${military} militari (${added} solo da adsb.lol)`);
