# Architettura

Questo documento descrive come è costruita **Ferrara Study Map**, quali scelte tecniche sono già realizzate e quali sono previste. È una fotografia del repository al **15 dicembre 2026**: dove una parte non esiste ancora, il testo lo dice esplicitamente.

## Principi guida

1. **Statico prima di tutto.** Il dataset delle sedi è un file JSON versionato: mappa e orari funzionano senza backend e senza chiamate al sito dell'università.
2. **Nessuna chiave API.** Mappa vettoriale con MapLibre e stile pubblico OpenFreeMap; nessun token da proteggere o da rinnovare.
3. **Nessun dato inventato.** Se una fonte non documenta un campo, l'interfaccia scrive «Non indicato». Il motore orari non deduce aperture non pubblicate.
4. **Due sezioni principali.** MAPPA e OPEN; la scheda sede, la pagina informativa e il pannello di moderazione sono viste secondarie raggiungibili da link diretti.
5. **Costo ricorrente zero** entro i piani gratuiti documentati in [EXTERNAL_SERVICES.md](EXTERNAL_SERVICES.md).

## Vista d'insieme

~~~text
┌──────────────────────────────────────────────────────────────────┐
│                        BROWSER / PWA                             │
│                                                                  │
│  index.html ──► main.tsx ──► App ──► router / componenti         │
│                                             │                    │
│              ┌──────────────────────────────┼───────────────┐    │
│              ▼                              ▼               ▼    │
│        router (hash)                 dataset statico    api client│
│        #/  #/aperto                  venues.json         (fetch)  │
│        #/sede/:id  #/info  #/admin        │                    │  │
│              │                            ▼                    │  │
│              │                     hours.ts (stato)            │  │
│              ▼                            │                    │  │
│     AppBar / VenueList / MapCanvas / VenueDetail …             │  │
│                                           │                    │  │
│                                  MapLibre GL + OpenFreeMap      │  │
└───────────────────────────────────────────┼────────────────────┘  │
                                            │ /api (stesso origine) │
                                            ▼                       │
                              ┌───────────────────────────┐          │
                              │  Node 22 + node:sqlite    │          │
                              │  valutazioni, segnalazioni│          │
                              │  moderazione e asset      │          │
                              └───────────────────────────┘          │
~~~

### Cosa esiste oggi

| Parte | File | Stato |
| --- | --- | --- |
| Tipi del dominio | src/types.ts | Completo |
| Dataset | data/venues.json, src/data/dataset.ts | Completo |
| Motore orari | src/lib/hours.ts, src/lib/time.ts | Completo, coperto da test |
| Routing | src/lib/router.ts | Completo |
| Mappa | src/components/MapCanvas.tsx, src/lib/mapStyle.ts | Completo il livello cartografico |
| Schede e moduli | src/components/*, src/pages/InfoPage.tsx, src/pages/AdminPage.tsx | Completi |
| Shell applicativa | src/main.tsx, src/App.tsx | Completa: montaggio verificato con `npm run dev` e con la build di produzione |
| Client API | src/lib/api.ts | Completo lato client |
| Backend | server/index.ts, server/db.ts | Implementato per lo sviluppo locale (Node 22, `node:sqlite`); non collaudato sotto carico |
| PWA | vite.config.ts | Configurata e generata dalla build (`dist/sw.js`, manifest e precache) |

## Frontend

### Avvio e composizione

index.html dichiara lang="it", viewport con viewport-fit=cover, manifest PWA, immagine Open Graph e un fallback noscript che rimanda alla pagina ufficiale delle sale studio. Il modulo /src/main.tsx monta React su #root e registra il service worker (`registerSW` con `immediate: true`); se manca #root lancia un errore esplicito invece di fallire in silenzio.

Lo stato applicativo è minimale e vive in un unico componente radice:

~~~text
App
├── route            (mappa | aperto | info | sede | admin)
├── now              (aggiornato ogni 30 s; gli stati si ricalcolano da soli)
├── filters          (testo, categorie, solo aperti)
├── snap             (altezza del bottom sheet dell'elenco)
├── selectedPoi      (punto di interesse scelto sulla mappa)
├── user             (LatLng, solo dopo consenso esplicito)
├── locating         (richiesta di posizione in corso)
├── askLocation      (dialogo di consenso, solo la prima volta)
├── toast            (messaggio breve con auto-dismiss a 2,8 s)
├── mapState         (loading | ready | error, con avviso «Riprova»)
└── mapKey           (rimonta la mappa quando si preme «Riprova»)
~~~

Non esiste uno store globale: i componenti ricevono props e callbacks, mentre MapCanvas conserva in useRef i riferimenti a onSelect/onState per non ricreare la mappa a ogni render. Questa scelta evita dipendenze e mantiene il bundle piccolo.

### Routing

Il routing è **hash-based**, così il deploy statico non richiede rewrite complessi e ogni scheda ha un URL condivisibile.

| Hash | Vista | Sezione principale |
| --- | --- | --- |
| #/ | Mappa con elenco e filtri | MAPPA |
| #/aperto | Sedi aperte adesso secondo l'orario pubblicato | OPEN |
| #/sede/:id | Scheda della sede (dialogo a tutto schermo) | — |
| #/info | Informazioni, fonti, licenze, privacy | — |
| #/admin | Moderazione delle segnalazioni | — |

parseHash normalizza #/, rimuove la barra finale e ricade su mappa per qualunque percorso sconosciuto; subscribe notifica i cambi di hashchange. `navigate()` scrive la forma canonica con barra (`#/mappa`, `#/aperto`, `#/info`, `#/sede/<id>`, `#/admin`), mentre `parseHash` accetta anche la forma senza barra (`#mappa`). La barra di navigazione evidenzia la sezione corrente con aria-current="page".

### Componenti

| Componente | Responsabilità |
| --- | --- |
| AppBar | Marchio, ricerca testuale, filtri per categoria e «solo aperti», conteggio risultati; misura la propria altezza con ResizeObserver e la pubblica come `--header-h` |
| VenueList | Elenco compatto delle sedi, con stato e posti |
| MapCanvas | Mappa MapLibre, marker, etichette, punti di interesse, posizione utente, controlli |
| BottomSheet | Pannello trascinabile a tre posizioni (peek / metà / pieno) che ospita elenco e scheda; pubblica `--sheet-h` con useLayoutEffect |
| VenueCard | Riga dell'elenco: nome, categoria, stato, posti, distanza |
| VenueDetail | Scheda completa con controllo segmentato Informazioni / Valutazione, orari, servizi, contatti, fonti; lightbox modale con focus trap e ripristino del focus |
| PoiDetail | Scheda sintetica dei punti di interesse |
| RatingPanel | Voto 0–10, media, numero di voti, modifica del proprio voto |
| ReportForm | Segnalazione di un'informazione errata, con contatto facoltativo |
| StatusPill | Etichetta di stato, con variante compatta per elenchi e mappa |
| icons | Icone SVG inline e marchio `BrandMark` (libro-segnaposto), nessuna libreria o font di icone |

### Mappa

MapCanvas crea una sola istanza MapLibre (center 44.8375 / 11.6225, zoom 14.1, intervallo 11–19) e la riusa per tutta la vita dell'app finché non si preme «Riprova» dopo un errore. Lo stile è il file locale `/map-style.json` (54 layer, palette calda desaturata, POI filtrati; 61 layer nell'istanza con i 7 aggiunti a runtime: cfr. `research/map/MAP_STYLE_NOTES.md`); le tessere vettoriali e i glifi arrivano da OpenFreeMap. Rotazione e pitch da gesto sono disattivati in pianta e vengono abilitati solo dalla vista 3D; l'animazione di dissolvenza è ridotta (120 ms) e rispetta prefers-reduced-motion.

All'evento load vengono aggiunte tre sorgenti GeoJSON:

| Sorgente | Contenuto | Uso |
| --- | --- | --- |
| venues | 18 sedi con id, name, shortName, category, status, seats | Marker e etichette |
| pois | 6 punti di interesse con id, name, subtype (5 monumenti + stazione) | Riferimenti urbani |
| user | Posizione dell'utente, vuota finché non viene richiesta | Punto con alone |

Gli stili sono espressi in MapLibre expression language: colore del marker in base a status, raggio maggiore per l'elemento selezionato tramite feature-state, alone semitrasparente, bordo bianco per il contrasto sul fondo. Le etichette delle sedi compaiono da zoom 13,7 (con collision detection: a zoom 14,1 se ne leggono 11 su 15 visibili sul desktop), quelle dei POI da 12,8. La selezione aggiorna feature-state senza ricostruire la mappa.

Colori di stato, definiti in src/lib/mapStyle.ts:

| Stato | Colore (allineato ai token CSS) |
| --- | --- |
| Aperto | #17603f |
| Chiude a breve | #7a5200 |
| Chiuso | #675e56 |
| Orario non indicato / da verificare | #47546a |

Credito dati: riga statica `.map-credit` (nessun controllo attribuzione MapLibre, nessun cerchio «i» da aprire) con i tre link © OpenStreetMap contributors · OpenMapTiles · OpenFreeMap; in overlay sta in basso a sinistra sopra il foglio (lascia il posto al toast 3D per 2,8 s), in colonna in basso a destra; in caricamento/errore il credito è nell'avviso; zoom nativo MapLibre 44×44 in alto a destra; pulsanti applicativi «La mia posizione», «Vista 3D» e «Inquadra tutte le sedi» in alto a sinistra in overlay (in colonna in basso a sinistra nella mappa). Il pulsante 3D si abilita se lo stile espone `building-3d` e inclina la camera a pitch 57°, bearing −21° con estrusione degli edifici (`src/lib/map3d.ts`); un secondo tocco riporta in pianta. La posizione è gestita dall'app (il componente riceve userPosition e locating): nessuna richiesta di geolocalizzazione parte senza un gesto esplicito dell'utente. L'istanza MapLibre è esposta come `window.__fsmMap` e il pitch come `#map[data-pitch]` solo per le verifiche automatiche.

La mappa ha role="application" e un'aria-label: le informazioni essenziali non vivono solo nella mappa, ma anche nell'elenco e nella scheda, così chi usa screen reader o tastiera non dipende dal canvas.

### Modello dati frontend

~~~text
Venue
├── id, name, shortName, category, address, geo {lat, lng, precision, source}
├── seatsTotal, rooms[] {name, seats, floor, ac}
├── services {wifi, accessible, access, power, ac}   // yes | no | partial | unknown
├── hours {validity, publishedValidity, weekly, periods[], closures[],
│          specialOpenings[], holidayPolicy, sourceLabel, sourceUrl, verifiedAt}
├── contacts {(telefono, email) solo se pubblicati}
├── sources[] {label, url, accessed}
└── photo {src, width, height, author, license, licenseUrl, sourceUrl, title, caption, credit, changes}

Poi {id, name, subtype, address, geo, note, photo}

Dataset {meta, venues[], pois[]}
~~~

Regola: **non si fondono sedi che condividono l'indirizzo**. Via Voltapaletto 11 ospita due schede distinte (biblioteca e dipartimento), così come Via Machiavelli 30 e Via Saragat 1: sono luoghi diversi con orari e posti diversi. La sovrapposizione viene gestita graficamente, non unendo i record.

## Logica degli orari

Il calcolo è puro e deterministico: stesse date e stesso dataset producono sempre lo stesso risultato. Tutti i riferimenti di orario usano Europe/Rome, anche quando il dispositivo è in un altro fuso.

### Precedenza nella risoluzione del giorno

~~~text
per una data D e una sede V:
  1. apertura straordinaria che include D   → usa le sue fasce      (fonte: special)
  2. chiusura che include D                 → nessuna fascia         (fonte: closure)
  3. periodo speciale che include D         → usa il suo orario      (fonte: period)
  4. orario settimanale del giorno          → usa le sue fasce       (fonte: weekly)
  5. D è festivo e holidayPolicy = unknown  → «orario non indicato»  (fonte: holiday)
~~~

Dettagli che contano:

- **Le eccezioni documentate valgono anche fuori dalla validità settimanale.** Una chiusura o un'apertura straordinaria pubblicata è valida di per sé, altrimenti l'app nasconderebbe proprio l'informazione più recente.
- **Più fasce nello stesso giorno** sono ammesse (pausa pranzo, rientri serali).
- **Fasce che attraversano la mezzanotte** (fine <= inizio, per esempio 08:00–01:00) vengono normalizzate aggiungendo 1440 minuti alla fine.
- **Festività italiane**: dieci festività fisse più Pasquetta, calcolate da italianHolidays. La politica della sede è unknown o closed; con unknown il giorno festivo non viene inventato e lo stato diventa «Orario non indicato».
- **expired** scatta solo quando la data corrente supera validity.to e non esiste un'eccezione documentata per oggi: in quel caso gli orari pubblicati non coprono più la data.

### Stati prodotti

getStatus restituisce un oggetto Status con kind, label, detail, closesAt, opensAt, note, source e ranges.

| kind | Etichetta estesa | Etichetta compatta | Quando |
| --- | --- | --- | --- |
| open | Aperto | Aperto | Adesso è dentro una fascia |
| closing-soon | Chiude a breve | Chiude presto | Mancano ≤ 30 minuti alla fine della fascia |
| closed | Chiuso | Chiuso | Fuori orario o giorno di chiusura |
| unknown | Orario non indicato | Da verificare | Nessuna informazione per oggi |
| expired | Orari da verificare | Orario scaduto | Validità terminata |

Per una sede chiusa il dettaglio indica la prossima apertura entro 21 giorni («Apre oggi alle 14:00», «Apre domani alle 09:00», «Apre il 07/01 alle 09:00»); oltre l'orizzonte compare «Nessuna apertura nei prossimi 21 giorni». Se la sede ha chiuso nel corso della giornata, il dettaglio riporta l'ultima chiusura («Ha chiuso alle 13:30»).

**Due casi non hanno uno stato dedicato.** Non esiste «apertura imminente»: la prossima apertura è descritta nel dettaglio di `closed` («Apre alle 14:00»). Una chiusura straordinaria non è uno stato autonomo: il giorno risulta `closed` e la nota della chiusura resta visibile nella scheda. Entrambi sono limiti noti dell'interfaccia attuale, non errori del calcolo.

### Aggiornamento dello stato

Lo stato non viene ricalcolato a ogni render: `App` tiene un solo timer che aggiorna `now` ogni 30 secondi, e i componenti derivano lo stato dalle props; la mappa ridisegna marker ed etichette quando `now` cambia. Non c'è un listener su `visibilitychange` né un ricaricamento del dataset a runtime: chi lascia l'app aperta a lungo vede comunque aggiornarsi lo stato entro mezzo minuto. Il fuso è sempre quello di Roma, quindi il risultato non dipende dall'ora del dispositivo.

### Test

tests/unit/hours.test.ts usa node:test e carica il dataset reale. Copre: fuso orario e ora legale, festività italiane, chiusura imminente, precedenza tra chiusure e aperture straordinarie, periodi estivi, stato scaduto, stato non indicato, raggruppamento settimanale e panoramica della settimana. Esecuzione: npm run test:unit (15 test, tutti verdi al 15/12/2026). Il comando node --test diretto non funziona perché gli import interni non hanno estensione; lo script usa tsx.

I test end-to-end stanno in tests/e2e/app.spec.ts e sono governati da playwright.config.ts. Il file di configurazione definisce tre profili: **mobile** (emulazione iPhone SE su Chromium), **desktop** (1440×900) e **api** (destinato ai test delle API). I profili mobile e desktop escludono i file `api.spec.ts`, che al 15 dicembre 2026 non esistono ancora: la suite esegue quindi 5 scenari per profilo, 10 esecuzioni in tutto, e le API non hanno copertura end-to-end.

Playwright avvia il backend da solo tramite `webServer` (`npx tsx server/index.ts` su 127.0.0.1:8791, con `DATA_DIR=.tmp/e2e-data` e un token amministrativo di test), attende `/api/health` e serve la build di produzione: per questo `pretest:e2e` esegue `npm run build` prima dei test. Comando: `npm run test:e2e`, dopo `npx playwright install chromium`.

## PWA

La PWA è configurata in vite.config.ts con vite-plugin-pwa e Workbox.

| Impostazione | Valore |
| --- | --- |
| registerType | autoUpdate |
| start_url | /?fonte=pwa |
| display / orientation | standalone / any (il layout si adatta a verticale e orizzontale) |
| Colori | sfondo #f8f4ed, tema #9a3b26 |
| Icone | 192, 512, maskable 512 (marchio libro-segnaposto, `docs/BRAND.md`) |
| Scorciatoie | /#/aperto, /#/info |
| Precaching | **/*.{js,mjs,css,html,svg,png,webmanifest,woff2,json}, esclusi photos/**, icons/icon-*.png e og-image.png |
| Fallback di navigazione | /index.html |
| Esclusi dal service worker | percorsi /api/ |

Cache runtime:

| Nome | Strategia | Voci | Durata |
| --- | --- | --- | --- |
| fsm-photos | CacheFirst | 40 | 30 giorni |
| fsm-map-style | StaleWhileRevalidate su `/map-style.json` (di norma già in precache) | — | — |
| fsm-map-tiles | CacheFirst su `tiles.openfreemap.org` (tessere e glifi) | 400 | 14 giorni |

Conseguenze pratiche:

- L'app si apre offline con la shell, il dataset, i font (Inter/Instrument Serif) e lo stile mappa già in cache; le foto vengono salvate solo quando vengono viste.
- Le tessere della mappa sono messe in cache **su richiesta**, non precaricate in blocco: non esiste una mappa offline completa e sarebbe scorretto prometterla. Lo stile è locale e quindi resta disponibile offline; senza tessere la mappa mostra l'avviso con «Riprova», mentre elenco e schede restano utilizzabili.
- Le risposte /api/ non vengono mai servite dalla cache: valutazioni e segnalazioni richiedono rete.
- In sviluppo il service worker è disattivato (devOptions.enabled: false), così non maschera modifiche.

## Backend

Il backend locale è un singolo processo Node 22 con `node:sqlite`, senza ORM e senza servizi esterni obbligatori. Vive in `server/`: `index.ts` gestisce HTTP, validazione, limiti di frequenza e file statici; `db.ts` crea lo schema, calcola gli hash e incapsula le query. **Non è necessario per consultare la mappa**: senza backend l'app resta in sola lettura e le funzioni che chiamano `/api` mostrano un errore comprensibile. Avvio: `npm run serve` (o `npm run dev:api` in watch mode), porta `PORT` con default 8787, database in `DATA_DIR`.

| Metodo e percorso | Corpo / header | Risposta |
| --- | --- | --- |
| GET /api/health | — | {ok, time} |
| GET /api/ratings/:venueId | header x-device-id | venueId, average, count, mine, updatedAt |
| POST /api/ratings | {venueId, score} + x-device-id | stesso riepilogo aggiornato |
| POST /api/reports | {venueId?, message, contact?} | {ok, message} |
| POST /api/admin/session | Authorization: Bearer token | {ok} + cookie HttpOnly fsm_admin |
| GET /api/admin/reports | Bearer | {items: ReportItem[]} |
| POST /api/admin/reports/:id | Bearer + {status} | {ok} |

Regole di implementazione:

- Il voto è compreso tra 0 e 10 e viene **arrotondato a passi di 0,5** sia dal controllo a schermo sia dal server (`Math.round(score * 2) / 2`). La media è calcolata in SQL con `AVG` e restituita arrotondata a un decimale insieme a `count`, così i due valori non possono divergere.
- Il client conserva in localStorage (`fsm.device.v1`) un UUID casuale e lo invia come `x-device-id` (8–100 caratteri, solo `[A-Za-z0-9._:-]`). Il server non salva l'UUID in chiaro: ne conserva SHA-256 con un sale casuale creato al primo avvio (`impostazioni`), con chiave primaria `(venue_id, device_hash)`. È una difesa **best effort**: senza account non è possibile garantire «un voto per persona».
- Limiti: 40 valutazioni l'ora per dispositivo, 6 segnalazioni l'ora per hash IP, 10 tentativi di accesso admin ogni 15 minuti; corpo massimo 8 KiB; messaggio di segnalazione 10–1200 caratteri; contatto facoltativo fino a 200 caratteri. Errori generici, senza dettagli interni; `Cache-Control: no-store` sulle risposte API.
- Il server serve anche `dist/` (`STATIC_DIR`): un solo processo basta per provare l'app completa, con fallback su `index.html` per le rotte hash e blocco dei percorsi che escono dalla cartella.
- La moderazione usa `ADMIN_TOKEN` da variabile d'ambiente, confrontato con `timingSafeEqual`; se è assente o più corto di 16 caratteri l'accesso risponde 503. Ogni accesso e ogni cambio di stato finiscono in `registro_admin`.
- Le segnalazioni sono moderate e **non modificano i dati ufficiali**: solo una persona, dopo aver verificato la fonte, aggiorna il dataset.
- Se previsto il deploy Cloudflare, la stessa logica gira su Workers con D1; node:sqlite resta per lo sviluppo locale. Lo schema è in [DATABASE.md](DATABASE.md).

Formato degli errori: { "error": "messaggio in italiano" } con status HTTP coerente; il client traduce timeout e rete assente in messaggi comprensibili («Il servizio non ha risposto in tempo», «Connessione non disponibile»).

## Sicurezza e privacy

| Rischio | Contromisura |
| --- | --- |
| Voti duplicati | UUID casuale del dispositivo, hash con sale sul server, unicità per sede, limiti di frequenza |
| Automazione e spam | Limiti di frequenza atomici per dispositivo, per hash IP e per rete (voti 40/ora device + 60/ora rete; segnalazioni 6/ora IP; admin 10/15 min), corpo massimo 8 KiB, moderazione manuale. **Turnstile** è implementato in `functions/_lib/core.ts` (`siteverify` con `TURNSTILE_SECRET_KEY`) e nel widget (`VITE_TURNSTILE_SITE_KEY`): attivo in produzione quando entrambe le chiavi sono impostate; in locale, senza secret, la verifica è saltata (dichiarato) |
| Accesso alla moderazione | Token ad alta entropia in variabile d'ambiente, confronto a tempo costante, nessuna UI pubblica collegata |
| Dati personali | Nessun account, nessuna email obbligatoria; **nessun IP in chiaro**: voti, segnalazioni, rate limit e tentativi admin usano solo hash SHA-256 con sale (sale in `impostazioni`); il contatto resta facoltativo e viene cancellato alla moderazione. Hosting (Cloudflare Pages) e anti-spam (Turnstile, quando attivo) ricevono la richiesta e l'IP in forma pseudonimizzata: dichiarato in Info |
| Geolocalizzazione | Solo dopo un gesto esplicito; la posizione resta nel browser e non viene inviata al server |
| Dipendenze | Nessun analytics, nessun font remoto, nessuna CDN di terze parti oltre a OpenFreeMap per le tessere |

Il testo completo delle informative è nella pagina #/info. L'unico cookie introdotto dal codice è `fsm_admin`, tecnico, `HttpOnly` e `SameSite=Strict`, presente solo dopo l'accesso alla moderazione e valido un'ora.

## Accessibilità

- **Contrasto**: token aggiornati il 18/12/2026 e verificati sul DOM reale: inchiostro #201b17 su carta #f8f4ed (15,57:1), inchiostro tenue #4c443d (8,70:1), grigio caldo #756a60 (4,80:1 su carta, 5,19:1 su superficie), terracotta #9a3b26 (6,33:1 su carta); pillole e testi secondari tutti ≥ 4,5:1. Dettaglio in `docs/QA.md` §5.
- **Focus**: :focus-visible con contorno terracotta di 2,5 px e offset 2 px su tutti gli elementi raggiungibili con Tab; anello dedicato su ricerca, link del credito dati, controlli mappa e lightbox (contorno bianco su fondo scuro).
- **Bersagli**: `.tab`, `.chip`, `.icon-btn`, `.sheet-grip`, zoom MapLibre (44×44), clear della ricerca (44×44) e pulsante 3D (64×44) tutti ≥ 44×44 px, verificati su 16 viewport. Il credito dati è una riga statica con link inline (esente da 44 px ai sensi di WCAG 2.5.8) con focus visibile.
- **Etichette**: ogni controllo ha aria-label in italiano; i filtri usano aria-pressed; la navigazione usa aria-current; le schede usano role="dialog" con aria-modal e titolo collegato; la vista mappa espone un h1 solo per screen reader; il controllo Informazioni/Valutazione è una tablist con due tab e pannelli role="tabpanel"; il lightbox è un dialogo modale con focus trap e ripristino del focus.
- **Stato non solo colore**: ogni stato ha un'etichetta testuale; il colore è un rinforzo.
- **Movimento**: animazioni ridotte o assenti con prefers-reduced-motion: reduce.
- **Lingua**: lang="it" e testi interamente in italiano; orari nel formato 24 ore.
- **Safe area**: variabili --safe-t / --safe-b per notch e barra gesti, viewport con viewport-fit=cover.

## Prestazioni

Scelte presenti: font auto-ospitati (Inter + Instrument Serif, ~90 kB totali, preload dei due file principali, nessun CDN), icone SVG inline, dataset locale caricato una volta, mappa inizializzata una sola volta (rimontata solo su «Riprova»), marker come layer vettoriali (non DOM), stile cartografico locale precacheato, foto WebP in tre misure (160, 640 e 1200 px; 39 file) con src/thumb, service worker che evita di riscaricare shell, font, stile e tessere viste.

Misure della build di produzione del 18 dicembre 2026 (`npm run build`, verde):

| Voce | Valore |
| --- | --- |
| Moduli trasformati | 45 |
| JavaScript | **deploy** (sitekey) `index-CloZo5YL.js` da 1.453.776 byte (400.789 byte gzip); **test** (senza sitekey, E2E/CI) `index-XzbU6g0m.js` da 1.453.752 byte (400.767 byte gzip) |
| Worker MapLibre | file separato `maplibre-gl-worker-*.mjs` da 524.620 byte |
| CSS | `index-D0vw3OQF.css` da 125.104 byte (20.970 byte gzip): `styles.css` + `styles-detail.css` + `styles-info.css` + `styles-admin.css`, MapLibre e tema scuro compresi |
| Font locali | 3 file woff2, ~91 kB (subset latino) |
| Stile mappa | `map-style.json` 60,5 kB + `map-style-dark.json` 60,5 kB (gzip 4,2 + 4,2 kB; palette colorata, POI per categoria) |
| Precache del service worker | 22 voci uniche, ~2.639,3 KiB effettivi (2.702.663 B misurati sulla build di test; deploy ≈2.702.687 B; incl. 3 icone app 248.963 B; il log di build riporta 25 voci / 2.396,21 KiB per 3 duplicati e senza le icone del manifest; include le notice); build di test: 25 voci / 2.396,19 KiB |
| Avviso di build | chunk oltre 500 kB, non bloccante |

I valori sono ricavati dai file in `dist/`; il precache è la somma degli asset elencati in `sw.js` e comprende il worker della mappa, che da solo spiega circa un terzo del totale.

Il peso è quasi tutto MapLibre: è il primo intervento da valutare (code-splitting o import differito non sono stati introdotti per non rimandare la mappa). Non sono stati misurati tempi di rendering, punteggi Lighthouse né consumo su rete mobile: **nessun numero di questo tipo è stato inventato**.

## Design system, restyling e mappa 3D (18 dicembre 2026)

Il restyling non ha cambiato il modello dati né i flussi: ha riscritto `src/styles.css` (oltre 1.000 righe, da 427), aggiunto il tema chiaro/scuro e rifinito la vista 3D, aggiornando i componenti visivi. Riferimenti: `docs/BRAND.md` (marchio, palette, tipografia), `research/map/MAP_STYLE_NOTES.md` (cartografia e 3D), `research/notes/MAP_UX_RESEARCH.md` (ricerca e decisioni), `docs/QA.md` (misure).

### Token e tipografia

- Colori: `--brick #9a3b26`, `--brick-dark #7a2c1b`, `--brick-soft #f7ebe4`, `--ink #201b17`, `--ink-soft #4c443d`, `--muted #756a60`, `--line #e9e0d5`, `--paper #f8f4ed`, `--surface #fffdfa`, `--surface-2 #f3ede4`; stati `--open #17603f` su `--open-bg #e6f1e9`, `--soon #7a5200` su `--soon-bg #fbf0d8`, `--closed #675e56` su `--closed-bg #efe9e1`, `--unknown #47546a` su `--unknown-bg #edf0f5`.
- Forme: raggi 10/12/16/22/28/999 px (token `--radius-xs/sm/base/lg/xl/pill`, `50%` per i cerchi); ombre `--shadow-1/2/sheet`; vetro `--glass` con `backdrop-filter` e `-webkit-backdrop-filter`; fallback per `prefers-reduced-transparency`, `prefers-contrast: more`, `prefers-reduced-motion`.
- Tipografia: `--font-sans` = Inter (variabile, 48 kB), `--font-display` = Instrument Serif (21 kB + 21 kB corsivo); display serif per marchio, titoli dei luoghi, titoli del foglio e numero della valutazione; Inter per il resto. **Scala chiusa a 8 dimensioni** con token `--fs-11/13/15/16/17/22/28/36` (16 px solo per input e ricerca; 36 px per valutazione e titolo scheda su desktop; minimo 11 px); la radice cresce a 16,5/17,5/18,5 px su schermi ≥ 1600/2000/2400 px. Dettaglio in `docs/BRAND.md` §6.
- Tutti i font sono in `public/fonts/` (SIL OFL) con preload in `index.html`; nessuna richiesta a CDN.

### Redesign UI «Quiet map» (revisione 15, build 19/12 01:48; rifiniture in revisione 17)

Richiesta del committente: «migliora tutto il progetto in modo che non sembri ai generato, rendi la ui più semplice e le info non essenziali nascondile in sottogruppi o organizza meglio in generale la ui deve essere pulita». La design review indipendente (`docs/reviews/DESIGN_REVIEW_BEFORE.md`) misura la baseline 00:03: 6,5/10 prodotto, 5,5/10 «non sembra generato» (header 226 px/26,8%, Info 10 sezioni/998 parole/5,74 schermate, dettaglio 3,16 schermate, 20 `backdrop-filter`, 41 ombre, 12 gradienti, serif in 7 ruoli, 18 pillole piene, card 105,8 px/~25 parole).

- **Design system v3**: token di colore **invariati**; superfici solide (niente vetro/blur sul foglio, niente gradienti decorativi; ombre: 1 soft + sheet); terracotta solo su CTA e barretta della tab attiva; **Inter per tutta la UI**, **Instrument Serif solo wordmark**; niente uppercase/letter-spacing/trattini decorativi; `.section-title` 17/650 sans; raggi token 8/10/14/20/24/999 (forme 10/14/20/22 + `50%`); classi condivise `.group` (details/summary), `.segmented/.seg`, `.kv`, `.btn/.btn-primary/.icon-btn/.chip/.field/.notice/.actions/.empty/.pill` (pallino+testo, niente fondi colorati). File: `src/styles.css` (772 righe, base e componenti condivisi) + `src/styles-detail.css` (185, importato da `VenueDetail`), `src/styles-info.css` (121, `InfoPage`), `src/styles-admin.css` (193, `AdminPage`); base `.detail/.detail-head/.detail-scroll/.detail-body/.detail-title` e posizionamento `.info-page` in `styles.css`.
- **Mappa ed elenco**: header 172 px a 390/375/400/412/414/430, 153 a 320 e sui telefoni corti (≤640 px: 360×640), 180 in colonna 768/1440, 109 in orizzontale 568×320; strip mappa visibile 378 px a 390 (era 324), 193 a 360×640 (era 174), 137 a 320; `sheetTop` invariato; controlli/zoom overlay y=182, credito solido con posizioni invariate. `AppBar`: brand-sub «Ferrara · sale studio» (niente conteggio duplicato), titolo foglio «Sale studio» su Mappa («Aperto adesso» su Aperto), sottotitolo con posti **filtrati** (`shownSeats`; vuoto = «0 luoghi · 0 posti»), filtri in **una riga scorrevole** (5 chip, 48 px; «Tutti» sticky a sinistra, «Aperto ora» sempre visibile, niente mask fade; su Aperto il chip «Aperto ora» è nascosto). `VenueCard`: foto 56 (50 a ≤359), titolo 16 (15 a ≤359), meta «Categoria · Via», piè = pallino+stato, posti, distanza; 108 px a 320, ~111 a 360–430 e 1440, 131 a 768; prima card intera ovunque. Tabbar: barretta terracotta animata in overlay, superficie tenue in colonna. `PoiDetail`: in overlay la scheda sostituisce il foglio (sheet nascosto, card 390×230 in y 552–782) e il credito dati resta visibile (y 523–544); in colonna card 320 sul lato mappa (1440: y 558–846) con credito visibile (y 867–888, bottom 54); in orizzontale 568×320 e a ≤359 il credito lascia il posto alla scheda; nessun doppio pannello.
- **Dettaglio sede**: hero 16:9 (223 px a 390; 560×339 a 1440, max-width 560), titolo Inter 28/650, 1 CTA primaria «Indicazioni» + «Chiama»/«Sito»; segmented 2 tab; Orari aperti (7 righe, oggi con pallino) + 5 sottogruppi chiusi (`<details>`): Dettagli degli orari, Spazi e servizi, Contatti, Dati e verifiche, Segnala un problema; scroll 390: 1,87 schermate (1.471/787 px) e 99 parole visibili (prima 3,16/325); 1440: 1,78 (1.488/837); Valutazione: rating 36 Inter, barra 4 px, nota privacy verbatim.
- **Info full-page**: 5 gruppi richiudibili («Come funziona» aperto; «Mappa, 3D e installazione»; «Dati, fonti e licenze»; «Privacy e dati personali»; «Accessibilità»); a 390 prima apertura 714 px / 140 parole, pagina 1,49 schermate (1.168/782), 174 parole visibili; a 1440: 1,03 schermate (858/837); tutte aperte ≈850 parole; in colonna la pagina usa tutto lo schermo (mappa nascosta, shell 760 centrata; prima 5,11 schermate nel pannello da 420); footer 5 chip → 1 riga; testi privacy/WCAG/theme invariati.
- **Admin**: login card centrata 420 px, toolbar chip «In attesa (N)»/«Tutte (N)» + «Aggiorna», tabella pulita che sotto 760 px diventa elenco a schede (niente scroll orizzontale), stati pallino+testo, azioni Accetta/Scarta, errori `role=alert`, token minimo client 24 allineato al server.
- **Test**: 203/203 (14 file, 7,3 min; conteggio invariato: `theme`, `three-d`, `ui`, `responsive`, `hardening`, `detail` aggiornati; `three-d` cattura il toast all'apparizione, deterministico su CI lenta); 50/50 worker; 15/15 unit; tsc 0. Contrasto: mappa 85, dettaglio 174/103, Info 68, admin 5; 0 fail; min 4,80/6,32. Design review AFTER: **8,5/10 prodotto, 8/10 non-sembra-generato**, APPROVATO; fix P1 #1–#3 e P2 #4 applicati nella build finale 01:48 (dettagli in `docs/QA.md` §20 e `docs/reviews/`).

### Tema chiaro/scuro

- `src/lib/theme.ts`: modalità `auto` (predefinita) / `light` / `dark`; `resolveTheme`, `applyThemeMode`, `applyResolvedTheme`, `watchSystemTheme`, `storedThemeMode`, `saveThemeMode`. Scrive `<html data-theme="light|dark">`, `color-scheme` e `meta[name="theme-color"]`; la scelta manuale vive in `localStorage['fsm-theme']` (nessun dato personale).
- `src/main.tsx` applica il tema prima di montare React; `App.tsx` tiene `themeMode`/`resolvedTheme`, ascolta `matchMedia` solo in `auto` e, al cambio del tema risolto, ricrea la mappa (chiave `mapKey + "-" + resolvedTheme`); `MapCanvas` riceve `theme` e sceglie stile, palette (`MARKER_PALETTES`), cielo/luce/rampa 3D.
- CSS: tutti i colori sono token in `:root`; il blocco `:root[data-theme="dark"]` li ridefinisce (superfici, inchiostri, stati, CTA, vetro, marchio, icone MapLibre). `html:not([data-theme])` ha fondo scuro via media query prima del JS. Nessuno script inline (CSP invariata).
- `InfoPage` riceve `themeMode`/`onThemeMode`/`resolvedTheme` e mostra la scheda «Aspetto» (chip Automatico/Chiaro/Scuro, `aria-pressed`, nota `aria-live`).
- Mappa: `public/map-style-dark.json` generato da `scripts/build-map-style-dark.mjs` (54 layer, stessi filtri/sorgenti/font); entrambi gli stili sono nel precache e in `StaleWhileRevalidate`.
- **Revisione 11 (monumenti 3D)**: `data/landmarks.json` (footprint e altezze OSM), `scripts/blender/build_landmarks.py` (Blender 4.2.3 LTS headless → `public/models/landmarks/*.glb` + `manifest.json` + `models-src/*.blend`), `src/lib/landmarks3d.ts` (custom layer MapLibre `landmarks-3d` + Three.js 0.180 + GLTFLoader, caricamento pigro, solo in 3D, fallback), `tests/e2e/landmarks3d.spec.ts`; tre chunk 3D e GLB fuori dal precache (cache runtime). Dettagli in `docs/LANDMARKS_3D.md` e `docs/QA.md` §16.
- **Revisione 10 (mappa colorata e 3D visibile)**: palette chiara/scura riscritta (`public/map-style.json`, `scripts/build-map-style-dark.mjs`): acqua azzurra, parchi verdi, aree colorate, edifici terracotta, strade ambra, POI colorati per categoria (`match` su `class`), etichette colorate con alone (contrasto 6,04–12,29 chiaro / 9,66–14,93 scuro). In `src/lib/map3d.ts`: rampa terracotta legata a `render_height`, altezza `max(7, render_height × 1,4)` (esagerazione dichiarata), opacità 1, luce 1,0/0,9, cielo `#a9ccea`/`#0a1524`. Verifiche: `tests/e2e/map-colors.spec.ts` (colori, POI, contrasto etichette, pixel 2D vs 3D), `theme.spec.ts` aggiornato; `validateStyleMin` 0 errori; `sharp` come devDependency per leggere i pixel. Dettagli in `docs/QA.md` §15.
- Marchio: `BrandMark` usa i token `--brand-1/2/3` e `--brand-cream` (tessera schiarita nel tema scuro); `mono` resta `currentColor`.

### Vista 3D (revisione 5)

- `src/lib/map3d.ts`: `SKY_SPEC`/`DARK_SKY_SPEC`, `LIGHT_SPEC`/`DARK_LIGHT_SPEC`, `BUILDING_RAMP_LIGHT`/`BUILDING_RAMP_DARK` (espressione `interpolate` su `render_height`), `applySceneTuning(map, dark)` che imposta cielo, luce, rampa, opacità 0.94 e `fill-extrusion-vertical-gradient: true`.
- Camera: pitch 57°, bearing −21°, zoom minimo 15.2; `dragRotate` attivo solo in 3D; `touchZoomRotate.enableRotation()`; il secondo tocco riporta in pianta (pitch 0, bearing 0, layer `none`).
- Gesti reali di MapLibre: touch a due dita, **Ctrl + trascina** o **tasto destro** col mouse, **Maiusc + frecce** da tastiera (Maiusc + trascina NON ruota: il toast è stato corretto in «Ctrl + trascina»).
- Toast: overlay sopra il foglio; in colonna in basso a destra dentro la mappa (non copre i controlli); scompare dopo 2,8 s.
- Test dedicati: `tests/e2e/three-d.spec.ts` (camera/rampa/ritorno, rotazione, 390×844, round-trip con la scheda, 768×1024 e 568×320, tastiera + reduced-motion); restano i 2 test in `responsive.spec.ts`.

### Layout adattivo

Due modalità decise dallo spazio disponibile (non dal modello di dispositivo):

- **overlay** (default sotto 760 px in verticale): mappa a tutto schermo; `.appbar` in alto (172 px a 390, 153 a 320 e sui telefoni corti ≤640); `.sheet` sopra `.tabbar`; `.map-controls` in alto a sinistra (y=182); zoom MapLibre in alto a destra; credito dati (`.map-credit`) solido in basso a sinistra sopra il foglio; `.map-status` in basso al centro, sopra il foglio. **POI**: la scheda sostituisce il foglio (`.poi-card` 390×230 in y 552–782) e il credito resta visibile (y 523–544).
- **colonna** (`@media (min-width: 760px), (orientation: landscape) and (max-height: 620px)`): griglia `clamp(320px, 37vw, 420px) minmax(0,1fr)` (in orizzontale compatto `clamp(270px, 42vw, 360px)`); header 180 px in colonna (768/1440), 109 in orizzontale; in colonna la scheda POI è una card 320 sul lato mappa (1440: y 558–846) con il credito visibile (y 867–888, bottom 54); in **Info** la pagina usa tutto lo schermo (mappa nascosta, shell 760 centrata); `.panel` a sinistra con `.appbar`, `.sheet` statico e `.tabbar` in fondo; mappa a destra con controlli in colonna in basso a sinistra, zoom in alto a destra, credito dati in basso a destra, avviso in alto al centro. Le stesse regole valgono per tablet, desktop e telefoni in orizzontale. In orizzontale compatto la riga del marchio e l'intestazione del foglio sono nascoste: la lista parte subito e mostra una scheda intera.
- Variabili runtime: `--header-h` (misurata da `AppBar` con `ResizeObserver`) e `--sheet-h` (impostata da `BottomSheet` con `useLayoutEffect` su elemento e `:root`). Da esse derivano `--map-top`, la posizione di controlli/zoom/credito/avviso e l'altezza del foglio a metà e a schermo intero: il foglio a metà garantisce sempre almeno 122 px di striscia sotto l'intestazione, quindi i controlli non vengono mai coperti.
- Altezze del foglio: `peek = clamp(196px, 38vh, 232px)`, `half = min(52vh, 100% − nav − safe − header − 122px)`, `full = 100% − nav − safe − header`. Snap iniziale: in overlay sempre `peek` (la mappa resta protagonista: 378 px visibili a 390×844; 324 prima della revisione 15); in colonna il foglio è statico. Il trascinamento (mouse o dito) sceglie lo snap più vicino in base alle altezze reali; il click che segue un trascinamento è soppresso; in colonna maniglia e chip «Espandi/Riduci» sono nascosti.
- Nessuna funzione viene nascosta sugli schermi piccoli. L'unica eccezione è il foglio a schermo intero (`data-snap="full"`), che copre la mappa e nasconde i controlli della mappa. In stato `data-map="error"` i controlli e lo zoom inutili sono nascosti e l'avviso con «Riprova» occupa la fascia sotto l'intestazione.
- Nella scheda: hero 16:9 (full-bleed su telefono; max 860 px centrato su desktop, con alone sfumato per i pulsanti); corpo max 860 px; riga del giorno evidenziata; controllo segmentato in alto; lightbox a tutto schermo.

### Mappa, stile e 3D

- `public/map-style.json`: 54 layer derivati dalla base `liberty` con palette e gerarchia riscritte (dettagli in `research/map/MAP_STYLE_NOTES.md`), servito da `/map-style.json` e precacheato; 7 layer applicativi aggiunti a runtime.
- `src/lib/mapStyle.ts`: URL, `MAP_ATTRIBUTION` (testo di riferimento del credito), `STATUS_COLORS`, `POI_COLOR`, `LABEL_INK`/`LABEL_HALO`, `APPLE_SKY`.
- `src/lib/map3d.ts`: `BUILDING_LAYER_ID = "building-3d"`, `THREE_D_PITCH = 57`, `THREE_D_BEARING = -21`, `setThreeD`, `applySceneTuning`, luce e cielo; **revisione 17**: `BUILDING_HEIGHT_SPEC` e colore della `building-3d` usano la maschera `distance` sui 14 poligoni/MultiPolygon di `src/data/monument-masks.json` (generato da `scripts/build-monument-masks.mjs`, `npm run masks`, da `data/landmarks.json`): dentro la maschera l'estrusione scende a 0,01 m e il colore è la base 2D (#f0d6b4 chiaro / #3d3229 scuro); 45 edifici OSM spenti (Castello 19, Duomo 11, Municipale 10, Ragione 4, Diamanti 1). MapLibre non supporta `within` sui poligoni (filtrava solo punti): si usa `distance`.
- Layer applicativi aggiunti a runtime: `venues-halo`, `venues-points`, `venues-labels` (da zoom 13,7, collision detection, `symbol-sort-key` per posti), `pois-points`, `pois-labels` (da 12,8), `user-ring`, `user-dot`.
- `window.__fsmMap` e `#map[data-pitch]` sono esposti per le verifiche; nessun dato utente.

### Componenti aggiornati

- `AppBar`: marchio 34 px, wordmark serif, sottotitolo con conteggio, ricerca, chip; `ResizeObserver` per `--header-h`.
- `BottomSheet`: tre snap con altezze fluide, chip Espandi/Riduci con `aria-expanded`/`aria-controls`, maniglia 44 px, `useLayoutEffect`.
- `VenueCard`: foto 64 px o segnaposto con icona libro, pillola di stato, fatti. `PoiDetail`: scheda con classi CSS proprie (`.poi-card`).
- `VenueDetail`: pulsante «Chiudi la scheda», lightbox con focus trap e ripristino, controllo segmentato `role=tablist` con frecce, pannelli `role=tabpanel`, righe servizi e sale con classi dedicate.
- `InfoPage`: hero con marchio 52 px, card «Mappa e vista 3D», griglia `auto-fit`, footer a badge, data dei dati da `meta.generatedAt`.
- `AdminPage`: tabella in `.table-wrap` scorrevole, pulsanti 44 px, card di login.
- `icons.tsx`: `BrandMark` (libro-segnaposto, varianti `tile`/`mono`, maschera per foro e costola).
- `src/lib/router.ts`: `navigate()` canonico con `#/`.

### Hardening pre-pubblicazione (revisione 13, build 19/12 00:03)

- **Ricerca e filtri** (`src/App.tsx`, `src/components/AppBar.tsx`): `foldSearch()` normalizza minuscole e accenti («universita» → 18 sedi); la ricerca copre nome, nome breve, via, ente, categoria (anche «sede esterna»), id e i sinonimi «aula sala studio posti»; categorie e ricerca valgono su entrambe le tab (Mappa/Aperto), il filtro persiste su Mappa, «Tutti» azzera, «Aperto ora» è un toggle su Mappa e un chip nascosto su «Aperto» (4 chip); empty state «Aperto» invariato. Nota POI Lidl ripulita in `data/venues.json`. Test: `hardening.spec.ts` 2×2 = 4.
- **Privacy e copy** (`src/pages/InfoPage.tsx`, `src/components/RatingPanel.tsx`): Info → Privacy riscritta — Cloudflare (hosting) e Turnstile (anti-spam) ricevono la richiesta e l'IP in chiaro; il DB dell'app conserva solo hash con sale (IP 24 h per il limite di frequenza, 180 gg nelle segnalazioni); voti anonimi con hash tecnico del dispositivo; cookie tecnico `fsm_admin`; titolare e contatti per i diritti via issue GitHub (`https://github.com/20eurosono20euro/AULFER/issues`). `RatingPanel`: «Non chiediamo dati personali: il voto è anonimo… hash temporaneo 24 ore». Info → Accessibilità: link del credito inline esenti da 44 px (WCAG 2.5.8), niente «pulsante dell'attribuzione», nessun testo informativo lungo in maiuscolo. Info → «Da dove vengono i dati» elenca anche OpenMapTiles e OpenFreeMap; ordine del credito unificato (`© OpenStreetMap contributors · OpenMapTiles · OpenFreeMap`) anche in loading/errore; rimosso il CSS morto del vecchio pulsante attribuzione.
- **Backend e sicurezza** (`functions/_lib/core.ts`, `server/index.ts`, `public/_headers`): **SEC-01** rate limit admin 10/15 min su tutte le rotte `/api/admin/*` (stesso bucket `admin:<ipHash>`), reset del bucket dopo un login valido, `ADMIN_TOKEN` ≥ 24 caratteri (Node allineato); **SEC-04** quota segnalazioni 6/ora consumata solo dopo validazione e Turnstile; **SEC-06** cache in `_headers` per `/models/landmarks/*` (30 gg), `/fonts/*` (1 anno immutable), `/map-style*.json` (1 h), `/og-image.png` (7 gg), `/THIRD_PARTY_NOTICES.txt` (1 gg), favicon/apple-touch (7 gg); **SEC-07** header di sicurezza anche sulle risposte API (CSP `default-src 'none'`, HSTS, `X-Frame-Options DENY`, `Referrer-Policy`, `Permissions-Policy`, nosniff).
- **Prestazioni e 3D**: miniature 160 px in `public/photos/*-160.webp` (14 file, ~68 KB; `scripts/build-photo-thumbs.mjs`, `npm run photos:thumbs`; `thumb` in `venues.json`: 10 richieste in lista ~50 KB invece di 640 px ~409 KB); `preconnect` a `https://tiles.openfreemap.org` in `index.html`; `src/lib/landmarks3d.ts`: GLB con timeout 20 s + `parseAsync`, toast «Monumenti 3D non disponibili: la mappa resta in 3D con gli edifici.» in fallback.
- **Pubblicazione in un comando**: `scripts/cloudflare-publish.mjs` (`publish:check`/`publish:dry`/`publish`), `scripts/verify-deploy.mjs` (`publish:verify`), `docs/PUBLISH_RUNBOOK.md`; `publish` esegue auth → D1 create/`database_id` → migrazioni remote → Pages project → widget Turnstile → segreti → build con `VITE_TURNSTILE_SITE_KEY` → deploy → verify.

### Revisione 17 — fix 3D Castello, rifiniture UI, deploy (19/12/2026, commit `811bbd9`)

- **3D**: maschera `building-3d` (`distance` su `src/data/monument-masks.json`, 14 poligoni/MultiPolygon: Castello fossato/mura/cortile/4 torri; Ragione corpo+Torre dei Ribelli; Duomo; Municipale corpo+2 torri; Diamanti) → 45 edifici OSM spenti, niente copertura/z-fighting; portale e ponte del Castello ricostruiti sul lato sud-ovest in `scripts/blender/build_landmarks.py` (ponticello OSM way 265042968): portale in pietra sul muro di cinta, ponte fino al bordo del fossato; GLB ricostruiti: Castello 4.616 tri/259.548 B, totale 23.748 tri/1.607.568 B, manifest 5.351 B. Pixel cambiati vs build 01:48: 1440 b0 371.930, b90 262.616, piazza 344.519, 390 50.759. D1/D3 risolti; D2/D4/D5/P3 aperti.
- **UI**: titolo foglio «Dove studiare» (brand-sub «Ferrara · sale studio»; «Aperto adesso» su Aperto); `--fs-12` su `.brand-sub`/`.tab`/`.map-3d-label` (credito/legale/FIT restano 11 px); empty ricerca/filtri con pulsante 44 px «Azzera ricerca e filtri»; «Aperto adesso» con 0 sedi: blocco compatto + heading «Chiuse o da verificare»; focus ring sul canvas (`#map canvas:focus-visible`); rimossi 19 token chiaro/16 scuro non usati e `.update-banner`; micro-polish. Geometrie invariate (header 172/153/180/109, sheetTop invariato, card 108/111/131); contrasto 0 fail (85/174/103/68/5; min 4,80/6,32).
- **File**: `src/lib/map3d.ts`, `src/data/monument-masks.json`, `scripts/build-monument-masks.mjs`, `package.json` (`masks`), `scripts/blender/build_landmarks.py`, `public/models/landmarks/castello-estense.glb` + `manifest.json`, `models-src/*.blend`, `src/App.tsx`, `src/components/VenueList.tsx`, `src/styles.css`, `src/styles-detail.css`.
- **Test**: E2E **203/203** (14 file, 8,4 min) sulla build di test senza sitekey; nessun test modificato; 50/50 worker; 15/15 unit; tsc 0; `notices:check` verde. Nota: l'E2E va eseguita senza `VITE_TURNSTILE_SITE_KEY` (con la sitekey il modulo segnalazioni richiede Turnstile e in locale il widget non si carica: comportamento atteso, non un bug).

### Revisione 18 — legenda della mappa, riapertura nelle sedi chiuse, icona Inquadra (19/12/2026, commit `3051a71`)

- **Legenda** (`src/components/LegendDialog.tsx`, nuovo): 4° controllo `.map-legend-btn` in `MapCanvas` (icona `LegendIcon`, `aria-label` «Legenda della mappa», `aria-haspopup` «dialog», `title`); dialogo centrato `role=dialog`, `aria-modal`, `aria-labelledby` con sfondo attenuato solido senza blur, card `--surface`, radius-lg, shadow-2, max-height con scroll interno; 8 righe `.legend-row`: Sedi di studio (Aperta adesso / Chiude a breve / Chiusa / Da verificare, colori da `MARKER_PALETTES`), Monumenti e luoghi d'interesse, Parchi e giardini, Acqua, La tua posizione, Vista 3D; chiusura Esc / X «Chiudi la legenda» / tocco fuori; focus sul pulsante di chiusura all'apertura e ritorno al pulsante legenda; animazione solo senza reduced-motion. Nuovo export `MAP_AREA_COLORS` in `src/lib/mapStyle.ts` (park/water allineati a `map-style*.json`: #c3e0ad/#9fd0ec chiaro, #1a3a27/#12465f scuro).
- **Riapertura in «Aperto adesso»**: `VenueCard` con prop `showNextOpen` (passata da `VenueList` solo nella tab Aperto): per le sedi chiuse con riapertura prevista il piè mostra `.card-next` «Apre lunedì alle 08:00» (ink-soft, ellissi) al posto della distanza, i posti restano; per orari da verificare/senza apertura prevista resta posti+distanza; in Mappa tutto come prima. `nextOpeningKey(hours, now)` in `src/lib/hours.ts` (chiave ISO data+ora nel fuso di Ferrara, confronto lessicografico) ordina «Chiuse o da verificare» per riapertura; le sedi senza apertura prevista restano in fondo nell'ordine originale. Copy empty: «… in ordine di riapertura.».
- **Controlli mappa**: «Inquadra tutte le sedi» da testo «FIT» a icona `FitIcon` (`.map-fit-btn`, `aria-label` invariata); controlli = 4 (posizione, 3D, inquadra, legenda): overlay 220×44, colonna 64×200, orizzontale 64×200; nessuna sovrapposizione (zoom a 334 a 390 / 264 a 320; credito a 358 in orizzontale, 4 px); header, sheetTop, card e prima card invariati; legenda 358×665 @390, 288×536 @320, 390×629 @1440.
- **Test**: 203 test invariati (nessun nuovo/rimosso); aggiornati `responsive.spec` (4 controlli, `/Legenda/i`, tap `.map-fit-btn`/`.map-legend-btn`), `a11y.spec` (legenda: aria-label, dialogo, 8 righe, testo «Cinque monumenti sono modellati in 3D», «Chiudi la legenda», Esc, focus di ritorno), `app.spec` (in Aperto il primo `.card-next` inizia con «Apre »); 50/50 worker, 15/15 unit, tsc 0; contrasto 85/174/103/68/5, 0 fail.
- **Deploy**: 19/12 14:45, deployment `32d49ee7` ( 3 file), `publish:verify` 28 PASS / 0 FAIL / 0 SKIP; smoke live: 4 controlli, legenda 8 righe, 16 card-next, nessun errore console.

### Revisione 19 — cache-busting dei modelli 3D (19/12/2026, commit `cde8222`)

- **Problema**: i client che avevano già visitato il sito continuavano a mostrare il GLB vecchio del Castello (pre-rev17) per via di URL stabile + `Cache-Control: max-age=2592000` + manifest `force-cache` precached + `CacheFirst` SW su `fsm-landmarks`.
- **Manifest**: `scripts/blender/build_landmarks.py` scrive per ogni modello `sha1` (12 hex del contenuto), `cacheBust` e `generated`; manifest 5.632 B (era 5.351).
- **`landmarks3d.ts`**: manifest con `cache: "no-store"`; GLB richiesti come `file + "?v=" + sha1`.
- **`vite.config.ts`**: `NetworkFirst` per `models/landmarks/manifest.json` (`fsm-landmarks-manifest`, timeout 4 s) registrata prima della regola modelli; modelli `CacheFirst` su `fsm-landmarks-v2` (maxEntries 24, 30 gg), sicura perché l'URL è versionato.
- **`public/_headers`**: `/models/landmarks/manifest.json` → `Cache-Control: no-cache` dopo `/models/landmarks/*` (live: `public, max-age=2592000, no-cache`); GLB restano `max-age=2592000` con `?v=sha1`.
- **Test**: `landmarks3d.spec.ts` (GLB con `?v=<12hex>`, sha1 nel manifest = sha1 del file); `verify-deploy.mjs` (28 check, manifest con sha1, GLB con `?v=sha1`); 203 test invariati. Build/deploy: 15:23 `5fd054b6` ( 5 file), verifica 28/28; dettagli `docs/QA.md` §23 e `docs/LANDMARKS_3D.md` §9.

### Revisione 20 — D2/D4/D5 chiusi: modelli 3D sul footprint reale (19/12/2026, commit `ebd79b1`)

- **Builder** (`scripts/blender/build_landmarks.py`): nuovi helper `street_edges` (lati di facciata su strada: normale uscente fuori dall'involucro convesso → esclude baie interne/giardino), `best_street_edge`, `facade_chain` (catena di lati consecutivi → frame cordale sul muro reale), `roof_poly` (tetto che segue il footprint: gronda anello+sporgenza → colmo lungo l'asse), `roof_follow` (tetto ad anello per footprint non convessi: gronda esterna + colmo su anello interno a 3,2 m + cap).
- **D2 Diamanti**: footprint reale a uncino; tetto `roof_follow`; 1.284 bugne solo sulle facciate su strada (erano 3.108), 6 cantonali, portale est, 82 finestre; 6.216 tri / 461.392 B (era 12.838 / 996.064). **D4 Municipale**: portale e 6 finestre sul muro reale lato piazza (max 0,4 m fuori); 3.239 tri / 181.016 B (era 3.335 / 186.200). **D5**: tetti Duomo/Ragione sul footprint (`fsm_roof` max 0,5 m e 1,0 m; erano 14,9 e 9,6); Ragione portico su catena reale (17 campate, 18 colonne; 2.079 tri / 114.936 B), Duomo finestre sul muro reale (770 tri / 45.892 B); Castello invariato (4.616 / 259.548 B). Totali **16.920 tri / 1.062.784 B**, manifest 5.631 B (sha1 nuovi). Deploy 16:01 `d584f3b8` (6 file: 4 GLB + manifest + `sw.js`), verifica 28/28; i modelli nuovi arrivano ai client grazie a `?v=sha1` (rev19); dettagli `docs/QA.md` §24 e `docs/LANDMARKS_3D.md` §10.

### Verifica

Tutte le misure e gli esiti sono in `docs/QA.md`: 16 viewport senza overflow né sovrapposizioni, tap target ≥ 44 px senza eccezioni, contrasto minimo 4,80:1, 3D verificata (pitch 57°, 276 edifici estrusi su desktop, 184 su telefono, ritorno a 0°), errore tessere/stile con retry, watchdog alla creazione (8 s), ritorno automatico su evento `online`, credito dati statico `.map-credit` (3 link, nessun cerchio «i») con credito nell'avviso in caricamento/errore, **203 test E2E** (14 file, build 19/12 01:48, 7,3 min) con il redesign «Quiet map» (revisione 15). Revisione indipendente in `MASTER_REVIEW.md`; audit in `docs/reviews/README.md`.

---

## Deploy (eseguito il 19/12/2026)

~~~text
https://ferrara-study-map.pages.dev  ──►  asset statici (dist/) + service worker
        │
        └──►  /api/*  ──►  Worker  ──►  D1 (valutazioni, segnalazioni, log)
~~~

Il frontend è completamente statico: qualunque hosting di file può servirlo. Variabili d'ambiente del backend locale: `PORT` (8787), `STATIC_DIR` (`dist`), `DATA_DIR` (cartella del database), `ADMIN_TOKEN` (obbligatorio per la moderazione; ≥ 24 caratteri), `API_TARGET` per il proxy di sviluppo di Vite. Il deploy Cloudflare è **online** su <https://ferrara-study-map.pages.dev> (Cloudflare Pages + Functions + D1; ultimo deployment `d584f3b8`, 19/12 16:01; verifica `publish:verify` 28 PASS / 0 FAIL / 0 SKIP; storia 11:31 con 3 FAIL → 11:42 → 13:40 `6f250c99` → 16:01). Aggiunge il segreto Turnstile (`TURNSTILE_SECRET_KEY`), la site key di build (`VITE_TURNSTILE_SITE_KEY`), il binding D1 e gli header di sicurezza/cache di `public/_headers`; il percorso completo è `npm run publish` (`docs/PUBLISH_RUNBOOK.md`), che orchestra auth → D1 → migrazioni → Pages → Turnstile → segreti → build → deploy → `publish:verify`; `publish:check`/`publish:dry` funzionano senza credenziali. I limiti dei piani gratuiti sono documentati in [EXTERNAL_SERVICES.md](EXTERNAL_SERVICES.md) e vanno riverificati: non sono garantiti.
