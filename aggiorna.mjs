// Aggiorna sito/voli.json con il traffico mondiale di OpenSky.
import { writeFile } from 'node:fs/promises';
const res = await fetch('https://opensky-network.org/api/states/all', { signal: AbortSignal.timeout(60_000) });
if (!res.ok) throw new Error(`OpenSky ha risposto ${res.status}`);
const { time, states } = await res.json();
const n = (x, k = 1, d = 0) => x == null ? null : +(x * k).toFixed(d);
const rows = states.filter(a => a[5] != null && a[6] != null && time - (a[3] ?? a[4]) < 300).map(a => [
  a[0], (a[1] ?? '').trim(), a[2] ?? '', n(a[5], 1, 3), n(a[6], 1, 3),
  a[8] ? 0 : n(a[7] ?? a[13], 3.28084), n(a[9], 1.94384), n(a[10]), n(a[11], 196.85), a[14] ?? '', a[8] ? 1 : 0]);
if (rows.length < 500) throw new Error(`Solo ${rows.length} aerei: fotografia non salvata`);
// La prima riga contiene l'orario dei dati.
await writeFile(new URL('sito/voli.json', import.meta.url), '[\n' + [[time], ...rows].map(r => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(new Date(time * 1000).toISOString(), rows.length, 'aerei');
