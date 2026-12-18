# Note di rilascio — Ferrara Study Map 1.1.0

**Versione:** 1.1.0
**Data:** 18 dicembre 2026
**Stato:** build di produzione verde in locale; l'applicazione **non è pubblicata** su un dominio pubblico.

Questa versione contiene il restyling completo dell'interfaccia, la mappa 3D (con rampa per altezza e gesti verificati), il tema chiaro/scuro automatico, il nuovo marchio (con variante per fondo scuro), i font auto-ospitati e il layout adattivo a tutti i dispositivi, oltre a correzioni di dati e di accessibilità. La versione 1.0.0 (15/12/2026) aveva già dataset, motore orari, PWA, backend e suite di base: qui si riassume che cosa cambia rispetto a quella e che cosa resta valido.

---

## Novità della 1.1.0

### Identità e design system

- **Nuovo marchio originale**: libro aperto che si chiude in una punta di segnaposto, su tessera terracotta (#9a3b26 → #7a2c1b), con crema #fbf4e6; varianti su tessera e monocromatica. Presente in `AppBar`, pagina Info, favicon, icone PWA, `apple-touch-icon` e immagine Open Graph 1200×630. Dettagli in `docs/BRAND.md`.
- **Palette rinnovata**: terracotta, carta calda (#f8f4ed), superfici (#fffdfa), inchiostro (#201b17), grigio caldo (#756a60), ottone (#8a5a1e); stati con contrasto verificato (aperto #17603f, chiude presto #7a5200, chiuso #675e56, da verificare #47546a). Tutti i testi misurati ≥ 4,80:1.
- **Tipografia**: Inter (variabile, 100–900) per l'interfaccia e Instrument Serif (400, normale e corsivo) per marchio, titoli dei luoghi e numero della valutazione. Font auto-ospitati in `public/fonts/` (SIL OFL, nessun CDN), preload, `font-display: swap`.
- **Design system**: `src/styles.css` riscritto (oltre 800 righe): token di colore, forma e tipografia, ombre morbide, vetro con `-webkit-backdrop-filter` e fallback `prefers-reduced-transparency`, `prefers-contrast: more`, `prefers-reduced-motion`, regole di stampa. **Scala tipografica chiusa a 8 dimensioni** (11/13/15/16/17/22/28/36 px, token `--fs-*`) e **raggi chiusi a 6 valori** (10/12/16/22/28/999 px, token `--radius-*`), con la radice che cresce su schermi molto grandi (16,5/17,5/18,5 px).

### Mappa in stile Apple Mappe

- **Stile MapLibre dedicato** (`public/map-style.json`, 54 layer + 7 applicativi = 61 nell istanza, servito da `/map-style.json` e precacheato): terra crema, acqua azzurro polvere (#c2dbe6), parchi salvia (#dce7cf), edifici beige con bordi morbidi, strade bianche con cordolo caldo, ferrovie a tratteggio, etichette italiane con alone caldo, POI commerciali filtrati. Nessuna chiave e nessun servizio a pagamento: tessere e glifi da OpenFreeMap.
- **Marker e etichette**: colori allineati ai token di stato; etichette delle sedi da zoom 13,7 invece di 14,9 (a zoom 14,1 se ne leggono 11 su 15 visibili sul desktop), etichette POI da 12,8.
- **Vista 3D reale**: il pulsante a strati inclina la camera a 57° con rotazione −21°, abilita la rotazione col trascinamento e mostra gli edifici estrusi con le altezze di OpenMapTiles (`building-3d`, 275–276 edifici nel centro di Ferrara a zoom 15,2); un secondo tocco riporta in pianta e nasconde il layer. Cielo e luce dedicati; rispetto di `prefers-reduced-motion`.
- **Errori gestiti**: se lo stile non si carica compare «Mappa non disponibile: controlla la connessione.» con pulsante «Riprova» (44 px); i controlli inutili sono nascosti; il retry ricrea la mappa. Prima restava «Caricamento…» all'infinito.
- **Controlli**: zoom nativo 44×44 in alto a destra; controlli applicativi (posizione, 3D con etichetta «3D» visibile, inquadra) in alto a sinistra in overlay o in colonna in basso a sinistra nella mappa; attribuzione compatta 44×44, cliccabile, con focus visibile, mai sopra foglio o controlli; allineamento corretto (margini MapLibre annullati).

### Tema chiaro/scuro e 3D (revisione 5)

- **Tema chiaro/scuro automatico**: segue `prefers-color-scheme` del dispositivo e cambia in tempo reale; in Info → «Aspetto» si può forzare **Automatico / Chiaro / Scuro** (salvato solo in `localStorage['fsm-theme']`). Il tema è applicato prima del primo render (nessun lampo); `data-theme`, `color-scheme` e `theme-color` sono coerenti.
- **Mappa notturna**: `public/map-style-dark.json` (54 layer, stesse sorgenti/filtri/font, generato da `scripts/build-map-style-dark.mjs`): fondo `#191815`, acqua `#1c2f37`, parchi `#1f2b1e`, edifici `#2a2621`, strade `#3b352d → #5a4a32`, etichette crema con alone `#1a1916` (8,24–14,93:1); segnaposto e POI con palette scura; icone MapLibre schiarite; logo con tessera schiarita (`#c96243 → #b24a30 → #983c26`).
- **3D rifinita**: edifici con **rampa di colore legata all'altezza reale** (`render_height`) e gradiente verticale (chiaro `#efe5d3 → #c6b191`; scuro `#3b352e → #6c604f`), luce 0,90/0,72, cielo notturno nel tema scuro; **toast corretto** in «Vista 3D attiva: ruota con due dita o Ctrl + trascina» (Maiusc + trascina non ruota: verificato); in colonna il toast va in basso a destra dentro la mappa (non copre i controlli); un marker toccato in 3D apre la scheda e, chiusa, il 3D resta attivo; Invio/Spazio e «riduci il movimento» verificati.
- **Contrasto**: tema scuro 0 violazioni (minimo 6,32; etichette mappa 8,24–14,93; segnaposto 8,63); tema chiaro invariato (0 violazioni, minimo 4,80). 23 coppie di token verificate da test automatico.
- **Test**: `theme.spec.ts` (5 test × 2) e `three-d.spec.ts` (6 test × 2); suite completa **181/181** (9 file, 4,7 min; poi 195/195, 12 file, 5,5 min nella revisione 9); unit 15/15.

### Layout adattivo (tutti i telefoni, tablet, desktop, monitor)

- **Due modalità guidate dallo spazio disponibile**, non dal modello di telefono: *overlay* sotto 760 px in verticale; *colonna* (pannello a sinistra, mappa a destra, tab in fondo al pannello) da 760 px oppure in orizzontale con altezza ≤ 620 px. Pannello da 320 a 420 px; in orizzontale compatto 270–360 px con marchio e intestazione del foglio nascosti per lasciare spazio alla lista. In overlay il foglio parte da `peek` (mappa protagonista: 324 px visibili a 390×844) e si allarga con il chip o la maniglia.
- **Niente più compromessi da iPhone SE**: controlli, zoom, attribuzione, ricerca e tab sono visibili e non sovrapposti su tutte le 16 viewport misurate (320×568 → 2560×1440, portrait e landscape). Le funzioni non vengono nascoste sugli schermi bassi; l'unica eccezione è il foglio a schermo intero, che copre la mappa.
- **Intestazione misurata** con `ResizeObserver` (`--header-h`) e foglio con `useLayoutEffect` (`--sheet-h`): posizioni calcolate sull'altezza reale, non su valori fissi. Il foglio a metà garantisce sempre ≥ 122 px di mappa sotto l'intestazione.
- **Foglio a tre snap** con altezze fluide: `peek` clamp 190–210 px, `half` min(52vh, spazio disponibile − 122 px), `full` tutto lo spazio tra intestazione e tabbar (la ricerca resta raggiungibile). Snap iniziale `peek` sotto 720 px di altezza, `half` altrimenti. Trascinamento con scelta dello snap più vicino.
- **Orizzontale**: a 568×320 l'intestazione si compatta (sottotitolo nascosto, ricerca 44 px, chip 44 px) e il pannello mostra circa una scheda con elenco scorrevole; a 844×390 due schede.
- **Tabella di verifica**: 16 viewport × 2 (overflow, sovrapposizioni, tap target, geometria) in `tests/e2e/responsive.spec.ts`; misure in `docs/QA.md` §4.

### Componenti e accessibilità

- **Scheda sede**: pulsante «Chiudi la scheda» distinto da «Torna alla mappa»; controllo segmentato Informazioni / Valutazione in alto (`role=tablist`, due `role=tab`, pannelli `role=tabpanel`, frecce ←/→, Home/End; 390×844: y 415); hero 16:9 (desktop 860×484 centrato: stato, azioni e tab entro la piega); orari con riga «oggi» evidenziata; servizi e sale con righe dedicate; lightbox con **focus trap** e ripristino del focus su `.hero-zoom`; Escape chiude prima il lightbox e poi la scheda.
- **Vista mappa**: `h1` solo per screen reader; controlli con nomi accessibili; chip `aria-pressed`; tab `aria-current`; mappa `role=application` con etichetta.
- **Focus visibile** su tutti gli elementi raggiungibili con Tab, compreso il pulsante «i» dell'attribuzione MapLibre e i pulsanti del lightbox (contorno bianco su fondo scuro).
- **Tap target**: `.tab`, `.chip`, `.icon-btn`, `.sheet-grip` ≥ 44×44 px su tutte le viewport; ricerca 44–46 px con font 16 px (niente zoom automatico iOS); zoom MapLibre, attribuzione e clear della ricerca 44×44 (nessuna eccezione).
- **Rotella ridotta**: animazioni e transizioni disattivate con `prefers-reduced-motion` (transizioni a 0 s, non 0,01 ms: lo stato cambia nello stesso frame).
- **Pagina Info**: card «Mappa e vista 3D», data dei dati da `meta.generatedAt` (15/12/2026), fonti e footer a badge.
- **Admin**: tabella in contenitore scorrevole, pulsanti 44 px, card di login; **corretto il bug che rendeva impossibile l'accesso dalla UI** (`POST` invece di `GET` su `/api/admin/session`).
- **Router**: hash canonico con barra (`#/mappa`, `#/sede/<id>`), compatibile con i link esistenti.

### Dati e fonti

- **URL ufficiale aggiornato**: la vecchia pagina `…/CMSPageWidget/SALE-STUDIO?locale=it` non risponde più; sostituita con `https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio` in `meta.primarySources` e in tutti i 41 riferimenti del dataset.
- **Chiusure natalizie 2026/27 aggiunte** per Dipartimento di Giurisprudenza (25–27/12/2026, 1–3/1/2027, 6/1/2027) e Complesso di S. Maria della Consolazione (25–27/12/2026, 1/1/2027, 6/1/2027), come pubblicate dalla pagina delle sale studio; le aperture straordinarie (24, 28–30, 31/12, 4–5/1) restano prioritarie.
- **`data/sources.json`**: nota dell'avviso 1116 corretta (gli orari sono nel testo HTML, non solo in locandina) e date di consultazione aggiornate al 15/12/2026; `meta.generatedAt` e `meta.version` allineati (15/12/2026, 1.1.0).
- **InfoPage**: la data «consultate il» usa `meta.generatedAt`, non più un valore fisso.
- Le chiusure/aperture del periodo sono documentate in `docs/DATA_SOURCES.md` e `research/notes/CHRISTMAS_2026.md`.

### Test e documentazione

- **Suite E2E**: da 5 a **9 file** e da 10 a **181 test** (181/181 passed, 4,7 min): `app`, `detail`, `a11y`, `pwa`, `responsive` (16 viewport, foglio, drag, orizzontale, resize, errore tessere, tessere lente, ritorno su evento online, 3D reale su desktop e telefono), `theme` (tema automatico + cambio runtime, scelta manuale/persistenza, contrasto dei token, layout scuro), `three-d` (camera/rampa/ritorno, rotazione mouse+tastiera, toast e sovrapposizioni, round-trip con la scheda, tablet/orizzontale, tastiera + riduci-movimento), `api` (validazione, limiti, moderazione, worker/CSP), `admin` (login e moderazione dalla UI).
- **Nuovi documenti**: `docs/QA.md`, `docs/BRAND.md`, `research/map/MAP_STYLE_NOTES.md`, `research/notes/MAP_UX_RESEARCH.md`, `MASTER_REVIEW.md` (revisione indipendente), `FERRARA_STUDY_MAP_CHECKLIST.md` aggiornata; aggiornati `README.md`, `docs/ARCHITECTURE.md`, `docs/DEVELOPMENT_LOG.md`, `docs/DATA_SOURCES.md`, `docs/EXTERNAL_SERVICES.md`.
- **Difetti corretti durante il QA e le revisioni MASTER**: accesso admin (POST), errore tessere con avviso e Riprova, titoli delle card che invadevano la pillola, chip «Aperto ora» fuori schermo, drag del foglio, «Espandi» no-op in colonna, tab in alto, tap target 44 (zoom/attribuzione/clear/3D), etichette mappa ≥ 4,5:1, numeri di contrasto, test admin idempotente, 3D su telefono (foglio a peek + toast), ritorno al tab Aperto, grammatica e «posti posti», cielo morto, micro-testi ≥ 11,2 px, raggi, hero 16:9; dopo la re-revisione: hero desktop 860×484, foglio di default a peek (324 px di mappa a 390), watchdog tessere alla creazione + ritorno automatico su evento online, attribuzione dal solo TileJSON (niente doppioni, credito in caricamento/errore), toast sopra il foglio, brand-sub «1 luogo», pannello max 420, thumb 62; infine: scala tipografica e raggi chiusi (R8), raggio 13 px eliminato (L2), messaggio «Caricamento lento della mappa…» dopo 5 s (L5). Elenco completo con gravità in `docs/QA.md` §3.

---

### Rifinitura UI e chiusura R1–R3 (revisione 9)

- **Segnaposto delle aule più grandi su telefono**: raggio 10,5 px (13 selezionato), alone 16/21, bordo 2,8 px, etichette 11,5–15 px, POI 6 px; **area di tocco 52×52 px** con scelta del segnaposto più vicino al punto toccato. Su desktop restano compatti (raggio 7, area 20×20). Verificato: 390×844 tocco a `25 px → scheda; 1440 clic a `30 px → nessuna scheda.
- **Transizioni e UI più moderna**: foglio in vetro (blur 24, `--ease-spring`), pillola attiva animata nella tabbar, **cursore scorrevole nel segmentato** (`:has`, con fallback), hover lift su schede/pulsanti/icone, ingresso della scheda (`detail-in` + zoom hero + `rise-in` a cascata), punto «Aperto» pulsante, zoom lightbox, toast con scala; `prefers-reduced-motion` azzera anche i ritardi, `prefers-reduced-transparency` toglie il blur.
- **Tema scuro — placeholder foto**: corretto un difetto reale (8 sedi senza foto: gradiente chiaro fisso con icona schiarita → `1,8:1); ora token `--photo-empty-*` scuri, contrasto icona/fondo ≥ 4,5:1 (`5,5:1). Scansione contrasto: chiaro 103/185/120/**60**/5 min 4,80; scuro idem min 6,32; 0 fail.
- **Backend (rilievi R1–R3 della revisione §12)**: IP admin solo come hash (`admin:<sha256(ip+sale)>`) e nessun IP in chiaro nel DB; rate limit **atomico** (12 report paralleli → 6+6; 60 voti paralleli → 40+20); tetto **60/ora per rete** sui voti oltre a 40/ora per dispositivo; cookie `fsm_admin` non autenticante (cookie-only → 401); HSTS in `_headers`; `THIRD_PARTY_NOTICES.txt` nel precache (25 voci); fail-open Turnstile solo senza secret, documentato.
- **Privacy (D2)**: in Info è dichiarato che hosting (Cloudflare Pages) e anti-spam (Turnstile, quando attivo) ricevono la richiesta e l'IP in forma pseudonimizzata, mentre il database conserva solo hash con sale.
- **Test**: nuova `tests/e2e/ui.spec.ts` (3 test × 2 = 6); suite **195/195** (12 file, 5,9 min, build 20:35); `test:worker` **47/47**; unit 15/15; typecheck 0.

### Credito dati senza cerchio «i» (revisione 12)

- **Richiesta**: «rimuovi questa parte (il cerchio con le i all'interno) che indica da dove sono state prese le mappe». Via il controllo attribuzione MapLibre (cerchio in vetro 44×44 con popup) e via `AttributionControl`; **resta il credito obbligatorio** (OSM ODbL, OpenMapTiles, OpenFreeMap) come **riga statica sempre visibile** `.map-credit`: `© OpenStreetMap contributors · OpenMapTiles · OpenFreeMap`, 3 link con `target=_blank` + `noopener`, `role="note"`, 11 px, vetro.
- **Posizione**: overlay in basso a sinistra sopra il foglio (350×21 a 390; 2 righe a 320–375; 1 riga da 400); colonna in basso a destra (1440: 1076–1426 × 867–888; 768: 416–754 × 976–1012; 568×320: 366–554 × 272–308). Nessuna sovrapposizione con controlli, zoom, intestazione, foglio o tabbar in 15 viewport; contrasto **9,3:1 chiaro / 10,2:1 scuro**.
- **Toast 3D**: in overlay il credito lascia il posto al toast (2,8 s) e torna dopo; in colonna resta visibile (toast 32 px sopra). In caricamento/errore il credito è nell'avviso (nessun doppione).
- **Test**: nuovo `tests/e2e/attribution.spec.ts` (2×2 = 4); aggiornati `responsive.spec.ts` e `three-d.spec.ts`; suite **199/199** (13 file, 7,4 min, build 22:11), worker 47/47, unit 15/15; contrasto DOM 0 fail (Info 61, mappa 103, min 4,80/6,32). Screenshot `.artifacts/restyle/rev12-credit-{390,1440}.png`.

### Monumenti 3D con Blender e Three.js (revisione 11)

- **5 monumenti modellati in 3D** con **Blender 4.2.3 LTS** (headless) da footprint e altezze reali OpenStreetMap: Castello Estense (mura sul perimetro reale, cortile, merlature, 4 torri angolari da 34 m, fossato con acqua, portale e ponte), Cattedrale di San Giorgio (21 m, facciata marmorea con tre portali, rosone, loggia cieca, tetto a due falde), Palazzo dei Diamanti (23 m, bugne a punta di diamante su quattro facciate, cantonali, tetto a padiglione), Palazzo della Ragione (16 m stima, porticato a colonne, loggia, Torre dei Ribelli 26 m), Palazzo Municipale (18 m, corte con cortile, merlature, torri della Vittoria 30 m e dell'Orologio 29 m). **23.700 triangoli**, 1,60 MB di GLB, sorgenti `.blend` in `models-src/`, generatore `scripts/blender/build_landmarks.py` (`npm run models`), manifest in `public/models/landmarks/manifest.json`, dati OSM in `data/landmarks.json` (ODbL).
- **Resa nella mappa** (`src/lib/landmarks3d.ts`): custom layer MapLibre `landmarks-3d` (`renderingMode: "3d"`) + Three.js 0.180 + GLTFLoader caricati in modo **pigro**; layer aggiunto solo attivando il 3D e rimosso tornando in pianta; posizione esatta con `MercatorCoordinate`, `rotateX(π/2)` e `defaultProjectionData.mainMatrix`; luci calde/fredde; `polygonOffset` per il depth test; **fallback sicuro** se manifest/GLB/Three non si caricano. Three (`746 KB raw / `193 KB gzip) e i GLB sono **fuori dal precache** (cache runtime); bundle iniziale +`3 KB.
- **Verifiche** (`landmarks3d.spec.ts`, 2 × 2 = 4): in 2D nessun layer/hook; in 3D 5 modelli su 5, layer custom 3d; screenshot visibili vs nascosti a 1440: **3.412 pixel** di differenza, centroide entro 110 px dalla media dei monumenti, ≥80% entro 200 px, area Castello ≥250 px; nessun rumore tra frame; a 390 scuro ≥900 px; a zoom 17,2 Castello ≈ 74.000 px, Duomo ≈ 44.800 px; GLB validati (magic/JSON/mesh/materiali/POSITION, altezze e span coerenti); fallback con `serviceWorkers: "block"` + route abort → `ready: false`, nessun layer, 3D attivo, nessun errore JS.
- **Altro**: Info aggiornata (monumenti 3D); `docs/LANDMARKS_3D.md` nuovo; notice 49 pacchetti (three) + attribuzione ODbL dei modelli; `BRAND.md` §4 con contrasto del glifo misurato sui pixel (5,40–6,77 chiaro; 4,16–5,16 scuro; logo esente da 4,5:1, ≥3:1 come elemento grafico). Suite **195/195** (12 file, 7,3 min, build 21:50); worker 47/47; unit 15/15.

### Mappa colorata e 3D visibile (revisione 10)

- **Palette colorata** (`public/map-style.json` + `scripts/build-map-style-dark.mjs` → `map-style-dark.json`): fondo avorio/blu notte, acqua azzurra `#9fd0ec`/`#12465f`, parchi verdi `#c3e0ad`/`#1a3a27`, aree colorate (ospedale rosa, scuole giallo, commerciale pesca), edifici 2D terracotta `#f0d6b4`/`#3d3229`, strade ambra `#f9d38f`/`#8a6a36` con casing caldi, **POI colorati per categoria** (scuole/università, biblioteche, parchi, ospedale, ferrovia, musei…), etichette colorate con alone (contrasto 6,04–12,29 chiaro; 9,66–14,93 scuro). Stili validati con `validateStyleMin`: 0 errori.
- **3D finalmente visibile**: rampa terracotta legata a `render_height` (`#fbe7c8 → #9c4a24` chiaro; `#7a5236 → #f5b273` scuro), altezza `max(7, render_height × 1,4)` (esagerazione dichiarata), opacità 1, luce 1,0/0,9, cielo `#a9ccea`/`#0a1524`. Misure a pixel: pixel terracotta 2D 0,07–0,08% → 3D **16,7%** (390 chiaro), 10,5% (1440 chiaro), **44,6%** (390 scuro), 43,0% (1440 scuro); saturazione 2D→3D 0,154→0,299 e 0,225→0,523.
- **Test**: nuovo `map-colors.spec.ts` (2 × 2 = 4: colori, saturazione/tonalità, POI, contrasto etichette, altezza/rampa/opacità e verifica a pixel 2D vs 3D); `theme.spec.ts` aggiornato; `sharp` aggiunto come devDependency. Suite **195/195** (12 file, 5,9 min, build 20:35); `test:worker` 47/47; unit 15/15; contrasto DOM 0 fail (min 4,80/6,32). Screenshot in `.artifacts/restyle/rev10-*.png`.

### Pronto per la pubblicazione (backend, Turnstile, notice, retention)

- **Backend Cloudflare**: `functions/api/[[path]].ts` + `functions/_lib/core.ts` (Pages Functions + D1) con lo stesso contratto del server Node: voti (media, upsert, arrotondamento 0,5), segnalazioni, moderazione, cookie admin, errori JSON in italiano, body max 8 KiB. `migrations/0001_init.sql` (5 tabelle) e `wrangler.toml`. Verifica: `npm run test:worker` → **47/47** su `wrangler pages dev` + D1 locale (Miniflare), senza account Cloudflare.
- **Turnstile**: verifica server-side (`siteverify` con `TURNSTILE_SECRET_KEY`; token mancante/non valido → 400, servizio non raggiungibile → 503) e widget client (`VITE_TURNSTILE_SITE_KEY`, tema auto, solo se la site key è impostata); provato con le chiavi di test ufficiali Cloudflare (che passa e che rifiuta).
- **Rate limit distribuito**: tabella D1 `rate_events` con inserimento condizionale **atomico** (`INSERT … SELECT … WHERE COUNT < max`): 40/ora per dispositivo + **60/ora per rete** sui voti, 6/ora per IP sulle segnalazioni, 10/15 min per IP sul login admin; verificato in sequenza e in parallelo (12 report → 6+6; 60 voti → 40+20; 40+20 voti su due device stesso IP → 429).
- **Privacy e retention**: 180 giorni su segnalazioni e registro admin, 24 ore sugli eventi di rate limit, contatto facoltativo azzerato quando la segnalazione viene chiusa; testo privacy in Info aggiornato; **nessun IP in chiaro** su D1 (voti, segnalazioni, rate limit e tentativi admin solo come hash con sale; verificato con dump dei file).
- **Notice**: `THIRD_PARTY_NOTICES.txt` (49 pacchetti, font OFL, dati OSM/OpenMapTiles/OpenFreeMap, foto Wikimedia) + copia servita e link in Info.
- **Cloudflare**: `public/_headers` (CSP con Turnstile, HSTS, sicurezza, cache), `public/_routes.json` (solo `/api/*` alle Functions), `.env.example`, script `dev:worker`, `db:migrate:local/remote`, `test:worker` (47/47), `notices` / `notices:check`, `deploy:preflight` / `deploy:pages`, CI `.github/workflows/ci.yml`. `wrangler` aggiunto come devDependency.
- **Nessuna pubblicazione eseguita**: nessun deploy, database remoto o token creato; la `dist/` finale è costruita senza site key Turnstile (widget nascosto) e i test UI restano 195/195.

## Che cosa resta dalla 1.0.0 (invariato)

- 18 sedi, 1.635 postazioni, 4 punti di interesse; orari settimanali, periodi, chiusure, aperture straordinarie; stato calcolato in `Europe/Rome` con precedenza aperture straordinarie → chiusure → validità → periodi → orario settimanale; festività italiane 2026; stati Aperto / Chiude a breve / Chiuso / Orario non indicato / Orari da verificare.
- Scheda con fonti e data di consultazione, «Non indicato» al posto di stime, foto Wikimedia Commons con crediti e licenze, valutazione 0–10 con passo 0,5 (media a un decimale; arrotondamento a mezzo punto lato server; un voto per dispositivo via hash), modulo di segnalazione con moderazione (`pending` / `accepted` / `rejected`), backend Node 22 + `node:sqlite` con limiti di frequenza e token admin, PWA con service worker e funzionamento offline della shell.
- Nessun account, nessun cookie di profilazione, nessun analytics, nessun font o script da CDN di terze parti; geolocalizzazione solo su consenso e mai inviata al server.
- Licenza MIT del codice; licenze OFL dei font; ODbL/attribuzione per i dati cartografici; foto con licenze libere documentate.

## Limiti noti e cose non verificate

- **Nessun test su dispositivo fisico** (iPhone/Android/tablet) né su Safari/WebKit, Firefox o GPU reali: verifiche solo su Chromium headless con emulazione viewport; la vista 3D non è stata misurata per prestazioni e consumi.
- **Nessuna verifica visiva umana sistematica**: le scelte estetiche si basano su riferimenti di mercato, palette, computed style, contrasto calcolato e misure; gli screenshot sono in `.artifacts/restyle/` e `.artifacts/master-restyle/` per un controllo umano.
- **OpenFreeMap** non offre SLA: può cambiare o interrompersi; la mappa mostra l'errore con «Riprova». Le tessere non sono scaricabili offline in blocco (scelta dichiarata).
- **Tema scuro**: disponibile e automatico dal dispositivo (con scelta in Info → Aspetto); manifest PWA, favicon e icone restano chiari (splash/barra possono essere chiari all'avvio); la mappa viene ricreata al cambio tema e il 3D torna in pianta.
- **Licenze di terze parti**: `LICENSE` del progetto, testi OFL in `public/fonts/` e `THIRD_PARTY_NOTICES.txt` (49 pacchetti con testi di licenza letti da `node_modules`, font, dati OSM/OpenMapTiles/OpenFreeMap, foto Wikimedia), generato da `npm run notices`, servito a `/THIRD_PARTY_NOTICES.txt` e linkato in Info → Note legali.
- **Rating dietro il tab «Valutazione»**: la discoverability è migliorabile con un riepilogo nella scheda; non introdotto per non aggiungere chiamate API e rischi di regressione.
- **Segnalazioni**: l'informativa dichiara 180 giorni di conservazione; nel backend Cloudflare la retention è automatica (pulizia a 180 giorni su segnalazioni/log, 24 ore sugli eventi di rate limit) e il contatto facoltativo viene cancellato alla moderazione. Il server Node locale (sviluppo/E2E) non applica la pulizia: i dati di test stanno in `.tmp/e2e-data`.
- **Deploy**: non eseguito. Il backend è però **pronto e verificato** su Cloudflare Pages Functions + D1 (`functions/`, `migrations/0001_init.sql`, `wrangler.toml`, 47/47 verifiche con `npm run test:worker`), con Turnstile, rate limit distribuito, retention e notice. Procedura, cancelli e limiti in `docs/PUBLICATION.md` §0–§3; servono account/credenziali GitHub e Cloudflare, D1 remoto, widget Turnstile e deploy.
- **Dati**: permangono i limiti dichiarati in `docs/DATA_SOURCES.md` (accesso alle sale e prese elettriche non documentati, festivi non univoci, alcune coordinate geocodificate, civici divergenti).

## File principali toccati (rispetto alla 1.0.0)

- Nuovi: `public/map-style.json`, `public/fonts/*`, `public/og-image.png`, `scripts/generate-icons.mjs`, `src/lib/map3d.ts`, `src/lib/mapStyle.ts` (riscritto), `docs/BRAND.md`, `docs/QA.md`, `research/map/MAP_STYLE_NOTES.md`, `research/notes/MAP_UX_RESEARCH.md`, `research/design/COMPARISON.md`, `research/design/PATTERNS.md`, `tests/e2e/{detail,a11y,pwa,responsive,api,admin}.spec.ts`, `MASTER_REVIEW.md`, `FERRARA_STUDY_MAP_CHECKLIST.md`.
- Riscritti: `src/styles.css`, `src/components/{AppBar,BottomSheet,MapCanvas,VenueCard,VenueDetail,PoiDetail}.tsx`, `src/components/icons.tsx` (BrandMark), `src/pages/InfoPage.tsx`, `src/lib/mapStyle.ts`.
- Aggiornati: `src/App.tsx`, `src/lib/router.ts`, `src/lib/api.ts`, `src/pages/AdminPage.tsx`, `index.html`, `vite.config.ts`, `package.json` (1.1.0), `data/venues.json` (1.1.0), `data/sources.json`, `README.md`, `docs/{ARCHITECTURE,DATA_SOURCES,DEVELOPMENT_LOG,EXTERNAL_SERVICES,RELEASE_NOTES}.md`.
- Rimossi: `scripts/generate_icons.py` (sostituito da `scripts/generate-icons.mjs`), `public/fonts/InterVariable*.woff2` (non usati).

## Verifica

Build verde (`tsc --noEmit` 0 errori, `vite build`), 15/15 test unitari, suite E2E completa (esito in `docs/QA.md` §9), 16 viewport senza overflow/sovrapposizioni, contrasto minimo 4,80:1, 3D verificata (pitch 57° → 0°, 275–276 edifici), errore mappa con retry, admin con login e moderazione. Revisione indipendente e punteggio in `MASTER_REVIEW.md`; pubblicazione **non eseguita** in attesa dei cancelli di `docs/PUBLICATION.md`.
