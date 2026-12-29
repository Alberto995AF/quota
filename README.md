# Quota

Mappa del traffico aereo e navale. Un'automazione scarica i voli circa ogni 15 minuti e ripubblica la pagina; tra un aggiornamento e l'altro le posizioni sono stimate da rotta e velocità.

La scheda di un volo mostra la rotta abituale del nominativo, solo se è coerente con posizione e direzione dell'aereo.

## Diretta

`sito/diretta.json` contiene l'indirizzo del ripetitore. Se è vuoto la pagina usa solo i dati periodici. Il ripetitore è in `diretta/worker.js` e si pubblica su Cloudflare Workers (piano gratuito); in locale si prova con `node diretta/prova.mjs`, aprendo la pagina con `?diretta=http://localhost:4683`.

La fonte della diretta è adsb.fi: solo uso personale e non commerciale.

## Navi

Le navi di Norvegia e Finlandia arrivano in diretta nel browser, senza intermediari. Il tipo (merci, cisterne, militari…) è quello dichiarato via AIS. Per l'Italia e il resto del mondo si apre la mappa incorporabile di MarineTraffic. Il percorso reale dei voli si apre sulla mappa di TheAirTraffic.

## Fonti

- Navi, Finlandia: [Fintraffic / digitraffic.fi](https://www.digitraffic.fi/en/marine-traffic/), CC BY 4.0
- Navi, Norvegia: [Kystverket, Kystdatahuset](https://kystdatahuset.no), NLOD

- Rotte: [adsbdb](https://www.adsbdb.com)
- Diretta: [adsb.fi](https://adsb.fi), percorsi rilevati da OpenSky Network
- Voli: [OpenSky Network](https://opensky-network.org), soggetti alle sue condizioni d'uso
- Voli militari aggiuntivi: [adsb.lol](https://adsb.lol) (ODbL)
- Modelli e classificazione militare: [Mictronics](https://www.mictronics.de/aircraft-database/), tramite [tar1090-db](https://github.com/wiedehopf/tar1090-db)
- Foto di esempio: Wikipedia e Wikimedia Commons, con autore e licenza nella scheda
- Confini: [Natural Earth](https://www.naturalearthdata.com), tramite `world-atlas`

Non usare per la navigazione.
