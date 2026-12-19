# Registro di sviluppo — Ferrara Study Map

Registro tecnico del lavoro svolto, in ordine cronologico. Serve a ricostruire le decisioni e il perché di alcune scelte, non a raccontare il progetto: la descrizione del prodotto è in `README.md`, l'architettura in `docs/ARCHITECTURE.md`, lo schema dati in `docs/DATABASE.md`.

**Avvertenza sulla fonte della cronologia.** Fino al 15 dicembre 2026 il progetto non era un repository Git: le date e gli orari di quel periodo derivano dalle date di modifica dei file (`stat`/`find -newermt`), dai documenti prodotti e dal contenuto del codice. Dal 18 dicembre il progetto è nel repository pubblico GitHub <https://github.com/20eurosono20euro/AULFER> (commit fino a `5ad80ba`), quindi per le fasi successive fanno fede anche i commit. Dove la ricostruzione è incerta viene scritto esplicitamente; non sono state inventate attività.

---

## 14 dicembre 2026 — dati, orari e impianto dell'applicazione

### Pomeriggio: ricerca delle foto e delle fonti

- Raccolta delle fotografie da Wikimedia Commons con verifica di autore, licenza e pagina originale. Materiale grezzo in `research/photos/raw/`, metadati in `research/photos/PHOTOS.json`, note in `research/photos/PHOTO_NOTES.md` (18:49-19:39).
- Conversione in WebP a due misure (640 e 1200 px) con lo script Python `scripts/build_photos.py`; output in `public/photos/` (26 file per 13 soggetti) e indice `photo`/`thumb`/crediti dentro il dataset.
- Raccolta delle fonti ufficiali per orari e servizi (pagine SBA/MyBiblioUnife, pagine dei dipartimenti e dei poli) e dei riferimenti cartografici: `research/geo/SOURCES.md`, `research/geo/nominatim.json`, `research/geo/GEO.json`, `research/geo/EXTRA_VENUES.json`.
- Copia locale dello stile OpenFreeMap `liberty` (`research/liberty-style.json`, 18:52) per poter ispezionare layer, glifi e attribuzione senza dipendere dalla rete durante lo sviluppo.

### Sera: motore degli orari, dataset e prima interfaccia

- `src/lib/time.ts` (19:30): fuso `Europe/Rome`, conversione delle date locali, festività italiane 2026, gestione dell'ora legale.
- `src/lib/hours.ts` (19:41) e `tests/unit/hours.test.ts` (19:41): motore di calcolo dello stato con la precedenza aperture straordinarie → chiusure → periodi → orario settimanale; gestione delle fasce che superano la mezzanotte e della validità scaduta. Il test unitario nasce insieme al motore, non dopo.
- `data/venues.json` (20:16): prima versione completa del dataset — 18 sedi, sale con capienza e piano, servizi, contatti, 4 punti di interesse, orari settimanali, periodi, chiusure, aperture straordinarie, fonti con data di accesso, metadati.
- `src/data/dataset.ts` e `src/lib/router.ts` (20:30): caricamento del dataset tipizzato e routing hash (`#/`, `#/aperto`, `#/info`, `#/sede/<id>`, `#/admin`) con le sole schede Mappa e Aperto come tab principali.
- `src/components/icons.tsx` e `StatusPill.tsx` (20:38): set di icone SVG inline (nessuna libreria, nessun font di icone) e pill di stato con etichetta testuale oltre al colore.
- `src/components/RatingPanel.tsx` e `src/lib/api.ts` (21:01): voto 0-10 con passo 0,5, media e conteggio dal backend, gestione degli errori di rete senza bloccare la consultazione.
- `src/components/ReportForm.tsx` (21:05): modulo di segnalazione con validazione minima (10 caratteri), contatto facoltativo, stato di invio e testo privacy.
- `src/types.ts` (21:14): tipi del dominio, con il campo `geo` (lat, lng, precisione, fonte) e il campo `access` distinto da `accessible`.
- `PoiDetail.tsx` e `VenueList.tsx` (21:23), `InfoPage.tsx` (21:50), `AdminPage.tsx` (22:10): schede dei punti di interesse, elenco con stati vuoti dedicati, pagina informativa e pannello di moderazione delle segnalazioni protetto da token.
- `src/main.tsx` (22:21): bootstrap React e registrazione del service worker con `registerSW({ immediate: true })`; evento `fsm:offline-ready` emesso alla prima disponibilità offline.
- `src/lib/format.ts` e `src/lib/geo.ts` (22:56): formattazione italiana di numeri, date e distanze; calcolo della distanza in metri per l'ordinamento per vicinanza.

### Notte: backend e icone

- `server/db.ts` (23:31) e `server/index.ts` (23:45): API locale con `node:http` e `node:sqlite` (`DatabaseSync`). Tabelle `impostazioni`, `valutazioni`, `segnalazioni`, `registro_admin`; WAL e chiavi esterne attive; sale SHA-256 per IP e dispositivo; limiti di frequenza; token amministrativo confrontato con `timingSafeEqual`.
- `scripts/generate_icons.py` (23:57): generazione delle icone PWA (192, 512, maskable 512) e delle icone del browser a partire dal marchio.

---

## 15 dicembre 2026 — PWA, correzioni, misure e documentazione

### Notte e prima mattina: prova end-to-end, misure, documentazione

- `scripts/smoke.mjs` (00:29): prima prova Playwright su viewport mobile (375×667, DPR 2, touch) contro il server locale alla porta 8787, con raccolta di errori di pagina, console e richieste fallite in `.artifacts/`.
- `docs/DATABASE.md` (00:39) e `docs/ARCHITECTURE.md` (00:45): documentazione dello schema e dell'architettura; `README.md` (00:48). Questi documenti sono stati riscritti e verificati contro il codice il 15 dicembre.
- `VenueCard.tsx` (00:40) e `AppBar.tsx` (00:52): rifiniture di card (foto 62×62, fatti in linea) e barra superiore.
- `playwright.config.ts` (01:29) e `tests/e2e/app.spec.ts` (01:47): configurazione Playwright con tre progetti (`mobile`, `desktop`, `api`), server avviato da Playwright stesso su porta 8791 con `DATA_DIR=.tmp/e2e-data` e `ADMIN_TOKEN` di test; cinque scenari su mappa, ricerca/filtri, scheda, tab e hash sconosciuto.
- `scripts/measure-layout.mjs` (01:51): matrice di misure DOM su sette viewport (320×568, 375×667, 390×844, 414×896, 768×1024, 1024×768, 1440×900) per verificare overflow orizzontale, altezze di pannello, barra tab e bersagli tattili; risultati in `.artifacts/layout.json`.

### Mattina: correzioni di interfaccia

Le ultime modifiche a questi file risalgono alla mattina del 15 dicembre; gli interventi corrispondono ai problemi trovati con le misure e con la prova end-to-end.

- `src/App.tsx` (08:22): ricalcolo dello stato ogni 30 secondi con un solo timer, filtro «solo aperti» (aperto e in chiusura imminente), ricerca su nome, nome breve, via ed ente, ordinamento per distanza quando la posizione è nota, dialog di consenso alla geolocalizzazione, toast con `role="status"`, conteggio accessibile delle sedi aperte.
- `src/components/VenueDetail.tsx` (09:12): scheda come dialog con `aria-modal`, foto hero con credito, blocco licenza e modifiche, lightbox con titolo accessibile e pulsante di chiusura etichettato.
- `src/components/BottomSheet.tsx` (10:30): pannello a tre scatti (peek 168 px, metà 46vh, pieno) con trascinamento su pointer events, `--sheet-h` propagato alla radice così i controlli della mappa restano sopra il pannello, maniglia e pulsante «Espandi/Riduci» con etichette che cambiano con lo stato.
- `src/styles.css` (12:07): token del tema (mattone `#9a3b26`, carta `#faf7f4`, stati verde/ambra/grigio/blu), contrasto corretto per lo stato chiuso, bersagli da 44×44 per i pulsanti icona, `:focus-visible` a 2 px, aree sicure `--safe-t`/`--safe-b`, `prefers-reduced-motion`.
- `scripts/capture-master.mjs` (13:24): cattura degli screenshot delle viste principali per la revisione, salvati in `.artifacts/screenshots/` (mappa nei tre scatti, Aperto, Info, scheda, lightbox, login admin, caricamento mappa).

### Pomeriggio: worker MapLibre, e2e e documentazione finale

- `src/components/MapCanvas.tsx` e `src/lib/mapStyle.ts` (14:37): il worker di MapLibre viene indicato esplicitamente con `setWorkerUrl(workerUrl)` e lo stile è importato da un modulo dedicato, per evitare che il bundler Vite serva il worker da un percorso non previsto (errore che impediva il caricamento della mappa in build).
- `package.json` (14:37): aggiunto `pretest:e2e` (`npm run build`) così `npm run test:e2e` verifica prima il typecheck e la build di produzione, come richiede il webServer di Playwright che serve `dist` — se la build manca, il test fallisce. `index.html` (14:37): rifiniture di head e meta.
- `docs/DATA_SOURCES.md` (15:51), `docs/EXTERNAL_SERVICES.md` (15:57), `docs/IMAGE_CREDITS.md` (15:59): aggiornati da altri ricercatori del progetto con le verifiche di fonti, servizi e crediti; non sono stati modificati durante la chiusura della documentazione.
- Chiusura della documentazione: `LICENSE` (MIT), `docs/RELEASE_NOTES.md`, questo registro, `FERRARA_STUDY_MAP_CHECKLIST.md` e revisione di `README.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`.

---

## Correzioni tecniche che vale la pena ricordare

Elenco dei problemi realmente incontrati e di come sono stati risolti nel codice; ogni voce indica il file da guardare, non una data certa.

| Problema | Soluzione nel codice |
| --- | --- |
| Il worker di MapLibre non veniva risolto nella build Vite, la mappa restava vuota | `setWorkerUrl(workerUrl)` in `src/components/MapCanvas.tsx` con URL importato da `src/lib/mapStyle.ts` |
| Il grigio dello stato «chiuso» era troppo tenue sul fondo carta | token `--closed` portato a `#6b625c` e uso della variante scura per il testo, in `src/styles.css` |
| Alcuni pulsanti icona erano sotto la dimensione minima di tocco | regola `.icon-btn` 44×44 px e spaziatura tra i controlli in `src/styles.css`; restano sotto soglia il chip dei filtri (36 px) e la maniglia del pannello (22 px), da correggere |
| Il pannello mobile copriva i controlli della mappa | `--sheet-h` scritto anche su `document.documentElement` in `BottomSheet.tsx` e controlli posizionati con quella variabile |
| Su desktop il pannello e la lista potevano allargare la pagina | layout a colonna con pannello a larghezza fissa e contenitori con `min-width: 0`; misurato su 1024×768 e 1440×900 con `docScrollW == innerW` |
| L'attribuzione cartografica occupava troppo spazio su mobile | attribuzione disattivata nel controllo MapLibre e reinserita in forma compatta con `collapseAttribution()` |
| La scheda e il dettaglio foto non erano annunciati correttamente | `role="dialog"`, `aria-modal`, `aria-labelledby`/`aria-label` e chiusura con Escape nella scheda |
| La selezione di un marker era difficile sul telefono | query dei layer in un riquadro di ±9 px attorno al tocco, invece del solo punto esatto |
| Il click su un punto di interesse poteva aprire la scheda sbagliata | identificativi con prefisso `poi:` e gestione separata in `MapCanvas.tsx` e `App.tsx` |
| `node --test tests/unit/hours.test.ts` falliva per import senza estensione | esecuzione tramite `tsx --test` nello script `test:unit`; il comando diretto è documentato come non funzionante |
| L'API senza `ADMIN_TOKEN` non doveva rompersi | `/api/admin/*` risponde 503 con messaggio esplicito se il token non è configurato; il resto delle API funziona normalmente |

---

## Verifiche eseguite e loro esito

Al 15 dicembre 2026, in locale:

| Verifica | Comando | Esito |
| --- | --- | --- |
| Typecheck | `npm run typecheck` | verde, nessun errore |
| Build di produzione | `npm run build` | verde: 43 moduli; `index-*.js` 1.416.006 byte (389.017 gzip), `index-*.css` 86.614 byte, worker MapLibre separato `maplibre-gl-worker-*.mjs` 524.620 byte; avviso di dimensione del chunk (non bloccante) |
| Test unitari | `npm run test:unit` | 15/15 verdi: fuso e ora legale, festività, apertura e chiusura imminente, precedenza chiusure/aperture straordinarie, periodi, stato scaduto e non indicato, raggruppamento settimanale, panoramica della settimana |
| Test end-to-end | `npm run test:e2e` (dopo `npm run build`) | 5 scenari Playwright su Chromium nei profili `mobile` (iPhone SE) e `desktop` (1440×900), quindi 10 esecuzioni; ultimo esito registrato in `test-results/.last-run.json`: `passed`. Il profilo `api` esiste in configurazione ma non ha ancora un file `api.spec.ts`, quindi non esegue test |
| Layout | `node scripts/measure-layout.mjs` | sette viewport, nessun overflow orizzontale (`docScrollW` uguale alla larghezza della finestra), pannello e barra tab sempre dentro la finestra; i bersagli sotto 44 px sono due: maniglia del pannello (22 px) e chip dei filtri (36 px) |
| Backend | `curl http://127.0.0.1:8787/api/health` con `npm run serve` | `{"ok":true,"time":"..."}`; senza sessione amministrativa `/api/admin/reports` risponde 401, e da codice risponde 503 quando `ADMIN_TOKEN` non è configurato |

**Non verificato**: Safari e iOS/Android su dispositivo fisico, Lighthouse, prova di carico, comportamento dietro un proxy reale, deploy su Cloudflare, comportamento offline su rete mobile reale.

---

## Lacune emerse durante la stesura della documentazione

Registrate qui perché vanno chiuse prima di una pubblicazione; le stesse voci ricompaiono nella checklist.

1. L'interfaccia dichiara una conservazione delle segnalazioni di 180 giorni (`ReportForm.tsx`, `InfoPage.tsx`) ma `server/` non contiene alcuna cancellazione automatica: le segnalazioni restano a tempo indeterminato.
2. `index.html` (meta description, `og:description`) e `package.json` (`description`) parlano di stato «in tempo reale», mentre il progetto calcola lo stato da orari pubblicati e non riceve aggiornamenti live: incoerenza da correggere.
3. `docs/ARCHITECTURE.md` e `InfoPage.tsx` dichiarano bersagli tattili di almeno 44 px; le misure registrate mostrano chip a 36 px e maniglia a 22 px.
4. `research/geo/SOURCES.md` parla di 5 punti di interesse, il dataset ne contiene 4.
5. Il campo `access` (condizioni di accesso) è `unknown` per tutte le 18 sedi; `power` (prese) è `unknown` per tutte.
6. Nessun aspetto di pubblicazione è stato affrontato: niente repository pubblico, niente hosting, niente dominio, niente database online.

---

## Convenzioni di questo registro

- Date assolute, formato italiano (giorno mese anno), fuso `Europe/Rome`.
- Le ore sono indicative e servono solo a ordinare le attività della stessa giornata.
- Nessuna voce viene aggiunta «perché il codice esiste»: se un lavoro è stato fatto ma non verificato, è scritto.
- Il registro non sostituisce la checklist (`FERRARA_STUDY_MAP_CHECKLIST.md`), che è lo strumento di verifica voce per voce.

---

## 16–18 dicembre 2026 — restyling completo, mappa 3D, logo, font locali, layout adattivo

Richiesta del committente: rifare l'interfaccia in modo sostanziale (non ritocchi), con palette elegante e coerente, mappa in stile Apple Mappe, logo originale, tipografia moderna, layout ordinato e **adatto a tutti i telefoni e i computer** (non più tarato su iPhone SE), più la mappa 3D. Il restyling non doveva introdurre regressioni funzionali.

### 16 dicembre — ricerca, font, prime proposte

- Ricerca comparativa su Apple Maps (web, DOM a 1440×900 e 390×844, linee guida HIG), Google Maps, Unife, Unipd, Affluences, Comune di Ferrara e base `liberty`: output in `research/design/COMPARISON.md` e `research/design/PATTERNS.md` (10 pattern, 5 anti-pattern, design system, checklist). Nessun input immagini disponibile: osservazioni solo da DOM e computed style, limite dichiarato.
- Font scelti: Inter (variabile) e Instrument Serif, SIL OFL. Scaricati i subset latini woff2 (48 kB + 21 kB + 21 kB) e i testi di licenza; rimossi i file variabili completi (388/352 kB) non necessari.
- Primi candidati di marchio (libro-segnaposto su tessera terracotta) esplorati in `.tmp/logo-designer/candidates.html`; il primo agente logo si è esaurito prima di consegnare e il secondo non ha prodotto file: il marchio finale è stato definito e realizzato dal lead il 18/12.
- `map-restyler` ha prodotto `public/map-style.json` (61 layer, palette Apple-like, layer `building-3d` con `render_height`), riscritto `MapCanvas.tsx` e aggiornato `mapStyle.ts`; verificato poi dal lead con sonda live (2D/3D).
- `e2e-tester` ha scritto `responsive/a11y/pwa/api/detail.spec.ts` ma si è esaurito prima di eseguirli; `e2e-tester-2` li ha estesi e compilati (145 test); il lead ha corretto i test fragili e aggiunto `admin.spec.ts`.

### 18 dicembre — realizzazione

- **Font**: `@font-face` locali in `styles.css`, preload in `index.html`, licenze OFL in `public/fonts/`.
- **Marchio**: `BrandMark` riscritto (libro aperto che si chiude in punta di segnaposto, maschera per foro e costola, varianti `tile`/`mono`), `public/favicon.svg`, icone 32/192/512/maskable/apple-touch-180 e `og-image.png` generate con `scripts/generate-icons.mjs` (Playwright) e `.tmp/og.mjs`; `scripts/generate_icons.py` rimosso; `docs/BRAND.md`.
- **CSS**: `src/styles.css` riscritto da zero (780 righe): token (terracotta/carta/inchiostro/ottone/stati), tipografia display+sans, vetro con fallback, raggi/ombre, tutte le viste, stampa, `prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast: more`.
- **Layout adattivo**: overlay sotto 760 px in verticale; colonna da 760 px o in orizzontale con altezza ≤ 620 px; header misurato con `ResizeObserver` (`--header-h`); foglio a tre snap con altezze fluide e `useLayoutEffect` (`--sheet-h`); nessuna funzione nascosta sui piccoli schermi; `layout` verificato su 16 viewport.
- **Mappa**: stile locale `/map-style.json`; marker con colori allineati ai token; etichette sedi da zoom 13,7 (11 su 15 leggibili a 14,1); attribuzione compatta e ricompattata anche su `resize`/`error`; zoom 40×40 allineato ai controlli; scoperto e corretto un difetto di posizionamento (margini MapLibre).
- **Mappa 3D**: `applySceneTuning` + `setThreeD`; toggle reale verificato: pitch 57°, bearing −21°, `building-3d` visibile con 275–276 edifici; ritorno a pitch 0 e layer nascosto; `window.__fsmMap` e `#map[data-pitch]` esposti per i test; descrizione in `research/map/MAP_STYLE_NOTES.md` e nella pagina Info.
- **Componenti**: `AppBar` (nuovo header, ResizeObserver), `BottomSheet` (snap fluidi, maniglia 44, aria), `VenueCard` (foto 64 o segnaposto), `PoiDetail` (classi proprie), `VenueDetail` (pulsante «Chiudi la scheda», segmented control con tablist/frecce/tabpanel, lightbox con focus trap e ripristino, classi per servizi/sale), `InfoPage` (hero, card 3D, fonti con data, footer a badge), `AdminPage` (tabella in wrapper scorrevole, pulsanti 44), `ReportForm` (`var(--surface-2)`), `App.tsx` (h1 sr-only, stato mappa loading/ready/error con Riprova, `data-map`, `data-tab`, snap iniziale adattivo), `router.ts` (hash canonico `#/`).
- **Difetti corretti**: `adminSession` usava GET invece di POST → accesso moderazione impossibile dalla UI (405); attribuzione MapLibre espansa in errore; toggle attribuzione senza focus visibile; URL `#mappa` vs `#/mappa`; doppio nome accessibile «Torna alla mappa»; transizioni a 0,01 ms con reduced-motion che lasciavano il foglio al frame precedente. Dettaglio in `docs/QA.md` §3.
- **Dati**: URL SALE-STUDIO non più valido sostituito in 41 punti di `venues.json` e in `meta.primarySources`; aggiunte le chiusure natalizie di Dipartimento di Giurisprudenza (25–27/12, 1–3/1, 6/1) e Complesso S. Maria (25–27/12, 1/1, 6/1); `generatedAt` e `meta.version` allineati (2026-12-15, 1.1.0); `sources.json` aggiornato (nota avviso 1116, date di accesso); `docs/DATA_SOURCES.md`, README e InfoPage aggiornati.
- **Test**: suite E2E portata a 7 file / 147 test; `responsive.spec.ts` riscritto per il contratto adattivo (16 viewport, due modalità, foglio, orizzontale, resize, 3D con pitch reale); `a11y.spec.ts` senza `test.fail` (h1 e focus trap risolti); `admin.spec.ts` nuovo; `api.spec.ts` corretto (header dispositivo, regex worker). Storia delle esecuzioni e difetti in `docs/QA.md`.
- **Documenti**: `docs/QA.md`, `docs/BRAND.md`, `research/map/MAP_STYLE_NOTES.md`, `research/notes/MAP_UX_RESEARCH.md`, `FERRARA_STUDY_MAP_CHECKLIST.md` aggiornata, `MASTER_REVIEW.md` (revisione indipendente), `docs/RELEASE_NOTES.md` 1.1.0, questo registro, `README.md`, `docs/ARCHITECTURE.md`, `docs/EXTERNAL_SERVICES.md` §8.
- **Verifiche**: build verde (tsc 0 errori), 15/15 test unitari, suite E2E completa (esito in `docs/QA.md` §9), 16 viewport senza overflow/sovrapposizioni, contrasto minimo 4,80:1, 3D verificata, errore mappa con retry, admin con login e moderazione. Non verificati: dispositivi fisici, Safari/WebKit, Firefox, screen reader, Lighthouse, Cloudflare.



### 18 dicembre, pomeriggio — revisione MASTER indipendente e correzioni (revisione 2)

La revisione indipendente (MASTER_REVIEW.md, master-reviewer-2) ha dato 7,8/10 — NON APPROVATO, con 16 difetti misurati (D1–D16). Correzioni applicate e verificate:

- D1 errore tessere: MapCanvas sorveglia "sourcedata" di openmaptiles; se dopo il load non arriva nessuna tessera entro 3 secondi passa a data-map="error" con avviso role=alert e pulsante «Riprova»; se le tessere arrivano dopo l'errore torna a ready; «Riprova» rimonta la mappa. Test E2E dedicato con blocco/sblocco di openfreemap.
- D2 card: la pillola di stato è stata spostata in una riga sotto (.card-foot, pill + fatti); titolo con overflow-wrap:anywhere; card compatte in orizzontale (foto 52, padding 9). Verifica: 0 sovrapposizioni titolo/pillola su tutte le 18 card in 6 viewport.
- D3 filtri: chip a capo (tutte e 5 visibili da 360 px e in colonna), riga singola con sfumatura, rotella, tastiera e swipe a <=359 px e in orizzontale; ordine: Tutti, Aperto ora, Biblioteca, Dipartimento, Sede esterna.
- D4–D5 foglio: offset del trascinamento in un ref e soppressione del click dopo il drag (sequenza peek→half→full→half→peek verificata col mouse); «Espandi» nascosto in colonna; in orizzontale niente riga marchio ne intestazione del foglio, prima scheda intera (140/140 px a 568×320); peek portato a 227 px a 320×568 con prima scheda intera; rimosso il riepilogo ridondante dal foglio, conteggi nel sottotitolo.
- D6: controllo Informazioni/Valutazione spostato in alto (390×844: y 415).
- D7: zoom 44×44, attribuzione compatta 44×44, clear ricerca 44×44, pulsante 3D 64×44 con etichetta «3D» visibile.
- D8: etichette mappa scurite (strade 6,58/6,10; quartieri 6,26; acqua 5,56; parchi 5,24).
- D9: numeri di contrasto ricalcolati e corretti in QA e BRAND (terracotta 6,33/6,83; bianco su terracotta 6,94; minimo gradiente 6,00; brick-dark 9,53; aperto 6,52); «61 layer» = 54 JSON + 7 runtime; 25 classi POI; QA §9 compilata con l'esito reale.
- D10: admin.spec.ts con IP finto casuale 198.51.100.x e device univoco per run (idempotente).
- D11: 3D su telefono: attivandolo il foglio scende a peek e un toast spiega come ruotare; test E2E dedicato a 390×844 (nella revisione 3, con il default peek, la mappa visibile a 390×844 e 320 px).
- D12: returnTab per tornare al tab di provenienza (Aperto) chiudendo la scheda.
- D13: grammatica «1 luogo»/«N luoghi», «1 sede aperta»/«N sedi aperte»; migliaia con punto in formatInteger (Intl in questo ambiente non raggruppava); rimosso il doppio «posti» in scheda e card.
- D14: rimosso il cielo blu morto in map3d.ts e il doppio hide del layer; applySceneTuning non forza più la visibilità.
- D15–D16: testo minimo 11,2 px; raggi 10/12/16/22/28/999; hero 16:9 (390×844: 390×219; 1440: 860×484); pannello 320–420 px (nella revisione 3 il massimo resta 420 anche a >=1800).
- Test: nuovi casi per errore tessere, drag, filtri a 320 px, 3D su telefono; aspettative aggiornate per pannello in orizzontale e chip a capo. Suite completa: 155/155 passed (2,1 min), unit 15/15.
- Documenti aggiornati: QA.md (riscritto), BRAND.md, MAP_STYLE_NOTES.md, ARCHITECTURE.md, README.md, RELEASE_NOTES.md, DATA_SOURCES.md, EXTERNAL_SERVICES.md, CHECKLIST, questo registro. Seconda revisione richiesta a master-reviewer-2 per il verdetto definitivo.



### 18 dicembre, sera — terza revisione (dopo la re-revisione MASTER a 8,8/10)

La re-revisione indipendente (MASTER_REVIEW.md §7, build 13:50) ha confermato risolti tutti i difetti alto/medio della prima revisione e ha dato 8,8/10, elencando i residui R1–R8. Correzioni:

- R1 hero desktop: su desktop il hero e ora largo quanto il corpo (max 860 px, centrato) invece di 1440 px: 860×484 (16:9). A 1440×900 titolo y 508, stato y 584, azioni y 621, segmentato y 689: tutto entro la piega (prima stato 910, azioni 947, tab 1015). A 390×844 hero 390×219 (1,78).
- R2 numeri: rimisurati sulla build 14:56 e riscritti in QA, BRAND, ARCHITECTURE, README, RELEASE_NOTES, MAP_STYLE_NOTES, CHECKLIST e questo registro: 390 3D sheetTop 550 e mappa 320 px (non 572/393); peek 320 = 216 px; prima scheda intera 110/110 (320), 114/114 (360–430), 119/119 (568×320 e 667×375), 101/101 (844×390), 132/132 (768×1024), 114/114 (1440); hero 860×484; contrasto 103/185/120/52/5 elementi, 0 fail, minimo 4,80 (scansione del revisore: minimo 4,53 sull'admin autenticato); «Aperto ora» visibile a 320 (3/5); breakdown suite = 159 test; build 14:56.
- R3 mappa protagonista: in overlay il foglio parte sempre da peek (non più half sotto 720 px). A 390×844: header 230, foglio 232, sheetTop 550 → 320 px di mappa visibile (prima 122). 414×896: 372 px; 430×932: 408 px; 375×667: 143 px; 320×568: 137 px. Il foglio si allarga con il chip o la maniglia.
- R4 watchdog: armato alla creazione della mappa (6,5 s) oltre che dopo il load (3 s); lo stato ready richiede almeno una tessera di base; con tessere ritardate 4,5 s la mappa arriva a ready (test E2E); se arriva l'evento online mentre la mappa è in errore, la mappa viene ricreata da sola (test E2E); se una tessera di base arriva dopo il load, lo stato torna ready. Durante il caricamento e in errore l'attribuzione MapLibre e nascosta e il credito dati e nell'avviso.
- R5 brand-sub: «Sale studio · 1 luogo» / «N luoghi» (pluralizzazione anche in AppBar).
- R6 attribuzione: rimossa customAttribution; l'attribuzione arriva dal solo TileJSON di OpenFreeMap (3 link: OpenFreeMap, © OpenMapTiles, OpenStreetMap), niente doppioni. In caricamento: credito compatto a 3 link nell'avviso (OpenFreeMap · OpenMapTiles · OSM con nome esteso per screen reader); in errore: credito esteso con «Dati:». Test E2E verifica 3 link espansi e box 44×44.
- R7 toast: spostato dentro .map-pane, sopra il foglio (bottom = nav + sheet + 8 px; max-width 64vw/340 px; con foglio full torna sopra la barra). A 390×844 in 3D: toast y 468–542, foglio a 550, non copre le schede; test E2E verifica toast.bottom <= sheetTop.
- R8 parziale: pannello max 420 px anche a >=1800 (rimosso il 440); thumb 62 px (56 a <=359, 52 in orizzontale); scala tipografica e raggi: minimo 11,2 px e raggi 10/12/16/22/28/999 ma restano ~14 dimensioni di testo e valori puntuali: dichiarato come parziale in CHECKLIST (PATTERNS §5: 9 pieni, 2 parziali, 1 fallito — la scala tipografica).
- Test: aggiunti «tessere lente (4,5 s)» e «se la connessione torna (evento online)» (2 test × 2 profili); suite completa 159/159 passed (2,4 min), unit 15/15. Aggiornate le aspettative: snap iniziale peek su tutti gli overlay, attribuzione condizionale (controllo MapLibre o credito nell'avviso), 3D telefono da peek con 320 px di mappa e toast sopra il foglio.
- Documenti: QA riscritto (revisione 3) con tabella «Numeri verificati sulla build 14:56»; aggiornati BRAND, ARCHITECTURE, README, RELEASE_NOTES, MAP_STYLE_NOTES, DATA_SOURCES, EXTERNAL_SERVICES, CHECKLIST. Terza revisione richiesta a master-reviewer-2 per il verdetto definitivo.

**Esito: APPROVATO — 9,1/10** (terza revisione indipendente, MASTER_REVIEW.md §8.5, 18/12/2026; percorso 7,8 → 8,8 → 9,1). R1–R7 risolti e verificati; R8 (scala tipografica/raggi) dichiarato parziale. Rilievi minori bassi L1–L5: L1 (0,7 px in errore a 320) corretto con padding 6 px nella build 14:56 (banner 163–287, foglio 290); L3 ripulito (y 415; niente 393/440); L2 documentato (raggio 13 px sul primo pulsante dello zoom); L4 (input ricerca 42 px dentro area 44 in orizzontale) e L5 (tessere artificialmente lente: ~16 s di caricamento) dichiarati in QA §10. `pwa.spec.ts` reso indipendente dalla porta: la suite passa anche con configurazioni Playwright su porte diverse (verificato dal revisore su 8792: 159/159). Quarto giro del revisore sulla build 14:56: 159/159, verdetto confermato.



### 18 dicembre, sera — revisione 4: chiusura R8 (scala tipografica e raggi), L2 e L5

Dopo l'approvazione 9,1/10 restava un solo punto formale aperto (R8: scala tipografica e raggi) più i rilievi minori L2 (raggio 13 px) e L5 (nessun messaggio per rete lenta). Chiusi tutti:

- **Scala tipografica chiusa**: introdotti i token --fs-11/13/15/16/17/22/28/36 in :root e rimappate TUTTE le font-size di src/styles.css su 8 dimensioni (11, 13, 15, 16, 17, 22, 28, 36 px). 16 px riservato a input e ricerca (evita lo zoom iOS); 36 px al numero della valutazione e al titolo della scheda su desktop; il testo più piccolo è 11 px (sottotitolo del marchio, tab, pillole, crediti, th, etichette di sezione). Rimossi gli override ridondanti (brand-title 22 px ovunque; sheet-head h2 22 px; info-head h1 28 px). L'attribuzione MapLibre resta a 11 px nativi.
- **Raggi chiusi**: token --radius-xs/sm/base/lg/xl/pill (10/12/16/22/28/999 px) usati in tutta la scheda; 50% per cerchi e punti. Eliminato il 13 px del primo pulsante dello zoom (L2: ora var(--radius-sm) var(--radius-sm) 0 0), il 18 px del toast (16), il 2 px della barra di sezione (pill), i 8/13/14/15 px residui.
- **L5 rete lenta**: in App.tsx, se data-map resta loading per 5 s, l'avviso diventa «Caricamento lento della mappa...» (testo, credito dati invariato); il watchdog di creazione in MapCanvas e portato a 8 s (dopo il load resta 3 s). Test E2E aggiornato: «tessere lente (6 s): compare il messaggio rete lenta e poi la mappa arriva a ready» (ritardo 6 s su tutte le richieste; a 5 s il messaggio, ready intorno ai 20 s: ~20 richieste su 6 connessioni).
- **Misure rifatte sulla build 15:43** (index-CjJ0-hVN.js, index-DlLCNwbY.css; precache 19 voci 2.175 KiB): header 153 (320), 213 (360), 226 (375-430), 109 (orizzontale), 231 (768-1440), 232 (1920), 237 (2560); sheetTop peek 290/346/373/550/602/638; prima scheda intera a tutti i viewport (111,6-132,8 px reali, fits: true); 3D telefono header 226, sheetTop 550, mappa 324 px, toast 469-542; dettaglio 1440: titolo 508 (36 px, h 38), stato 589, azioni 625, segmentato 693; 390: segmentato 416 per biblioteca-architettura (sottotitolo 1 riga), 441 per biblioteca-lettere (sottotitolo 2 righe); contrasto 103/185/120/52/5 elementi, 0 fail, minimo 4,80; testi a 11 px tutti >= 4,80:1.
- **Audit delle dimensioni effettive** (computed style): unione = 11/13/15/16/17/22/28/36 (8 dimensioni); raggi 10/12/16/22/28/999 + 50%. Durante l'audit è emerso un 11,52 px residuo (label «FIT» con fontSize inline 0.72rem in MapCanvas, ora var(--fs-11)) e il titolo scheda desktop era rimasto a 28 px invece di 36 (media query ≥1200 corretta).
- **Test**: suite completa 159/159 passed (2,6 min) su 8791, build 15:43 congelata; unit 15/15; nessuna regressione (a11y+detail 38/38 in anticipo). Aggiornati QA (revisione 4, tabella «Numeri verificati sulla build 15:43», righe 16/23-28, §8-§10), BRAND (§6 scala e raggi), ARCHITECTURE, RELEASE_NOTES, MAP_UX_RESEARCH, CHECKLIST.
- Richiesta a master-reviewer-2 una quinta passata sulla build 15:43 per confermare la chiusura di R8/L2/L5 e aggiornare MASTER_REVIEW.md (§10) con il verdetto finale.


**Esito quinta passata: APPROVATO — 9,2/10** (MASTER_REVIEW.md §10, build 15:43; percorso 7,8 → 8,8 → 9,1 → 9,2). R8 chiuso (8 dimensioni effettive: 11/13/15/16/17/22/28/36; 6 raggi: 10/12/16/22/28/999; nessun 11,52 px — label FIT corretto — e nessun 13 px), L2 chiuso, L5 chiuso (messaggio «Caricamento lento della mappa…» a 5 s; ready ~20 s con 6 s su tutte le richieste), L4 resta dichiarato; 159/159 E2E rieseguiti dal revisore su 15:43 (2,2 min, config isolata 8792) e da me su 8791 (2,6 min); 16/16 viewport puliti, 0 fail di contrasto. Le 2 segnalazioni documentali del revisore sono chiarite nell'addendum in MASTER_REVIEW.md: il segmentato a 390×844 è 416 per biblioteca-architettura (sottotitolo 1 riga) e 441 per biblioteca-lettere (sottotitolo 2 righe), entrambi sopra la piega; «Riprova» è 77×44 (corretto in QA §6); prima scheda 844×390 = 102,6 px; tessere lente → ready ~20 s (non ~6 s).


### 18 dicembre, sera — revisione 5: tema chiaro/scuro automatico, 3D completata e verificata, guida account

Su richiesta del committente («aggiungi anche la modalità dark/light che si adatta in base alla modalità del dispositivo», «finisci la parte in 3D e verifica se è tutto corretto») e in vista della pubblicazione:

- **Tema chiaro/scuro** (src/lib/theme.ts, src/main.tsx, App.tsx, InfoPage.tsx, src/styles.css): default auto da prefers-color-scheme con ascolto matchMedia e cambio a runtime; scelta manuale Automatico/Chiaro/Scuro in Info → «Aspetto» (chip 44 px, aria-pressed, nota aria-live), salvata in localStorage fsm-theme; data-theme su html impostato prima di React (nessun lampo; html:not([data-theme]) scuro via media query); theme-color e color-scheme aggiornati; nessuno script inline (CSP invariata). Al cambio del tema risolto la mappa viene ricreata con lo stile giusto (l'eventuale 3D torna in pianta: dichiarato).
- **Mappa scura**: public/map-style-dark.json (54 layer, stesse sorgenti/filtri/font; fondo #191815, acqua #1c2f37, parchi #1f2b1e, edifici #2a2621/#3a352e, strade #3b352d→#5a4a32, etichette crema con alone #1a1916, 8,24–14,93:1) generato da scripts/build-map-style-dark.mjs; MARKER_PALETTES.dark in mapStyle.ts; icone MapLibre schiarite via CSS; logo con tessera schiarita (#c96243→#b24a30→#983c26) via token --brand-*; favicon/icone PWA restano chiare (nota). Entrambi gli stili nel precache (20 voci, 2.239 KiB) e in SWR.
- **3D — bug e rifiniture**: (1) il toast diceva «Maiusc + trascina» ma in MapLibre il trascinamento ruota con **Ctrl + trascina** o **tasto destro**; verificato con sonde: Shift+drag NON ruota, Ctrl-drag −21°→+75°, right-drag −21°→+67°, Maiusc+←/→ e Maiusc+↑/↓ ruotano/inclinano, dragRotate attivo in 3D; toast corretto in «Vista 3D attiva: ruota con due dita o Ctrl + trascina» e scheda Info aggiornata con tutti i gesti. (2) Edifici: da colore piatto a **rampa per altezza reale** (render_height) in chiaro e scuro + fill-extrusion-vertical-gradient: true; luce 0,90 (chiaro) / 0,72 + cielo notturno #0f1720 (scuro). (3) In colonna il toast va in basso a destra dentro la mappa (prima centrato: a 568×320 sfiorava i controlli); in overlay resta sopra il foglio (390×844: 250×55 a 487–542; 320×568: 205×55 a 227–282). (4) Round-trip: marker in 3D → scheda → chiusa, 3D ancora attivo; Invio/Spazio e reduced-motion verificati.
- **Misure**: edifici 3D 276 (1440×900, chiaro e scuro), 198 (768×1024), 184 (390×844), 166 (320×568), 149 (844×390), 76 (568×320). Tema: auto scuro → body rgb(22,21,19), stile Dark, bg #191815, water #1c2f37, label #f2ecdf, halo #1a1916, venueStroke #171614, venueLabel #f4eee3, logo stop rgb(201,98,67); auto chiaro → stile chiaro, bg #f8f4ec, venueStroke #ffffff, logo stop rgb(181,76,49). Contrasto: chiaro 103/185/120/58/5, 0 fail, min 4,80; scuro 103/185/120/58/5, 0 fail, min 6,32. Layout scuro 6 viewport: stessi header/sheetTop (153/213/226/109/231; 390: sheetTop 550, strip 324), prima scheda intera, overflow 0.
- **Test**: tests/e2e/theme.spec.ts (4×2=8) e tests/e2e/three-d.spec.ts (6×2=12); suite completa **179/179 passed (4,5 min)**, 9 file; unit 15/15; build 16:43 (index-guJS9KpI.js, index-DRjonJwx.css, precache 20 voci 2.239 KiB).
- **Documenti**: QA revisione 5 (§5 contrasto scuro, §6 3D, §7 gesti/tema, §8, §9 179/179, §10 limiti, nuove §11 Tema chiaro/scuro e §12 Vista 3D); BRAND (palette scura, logo chiaro/scuro); ARCHITECTURE (tema, 3D); MAP_STYLE_NOTES (rampa, gesti, stile scuro); MAP_UX_RESEARCH (decisioni 17–18); RELEASE_NOTES; README; CHECKLIST; PUBLICATION (§0 guida account GitHub/Cloudflare, cancelli aggiornati). Screenshot: 11 in .artifacts/restyle/ (dark-*, light-3d-*).
- **Prossimo passo**: pubblicazione. Il committente sta creando account GitHub e Cloudflare; la guida operativa (passi, permessi minimi, cosa serve, sicurezza) è in docs/PUBLICATION.md §0. Restano da fare prima del deploy: notice licenze (G5), Worker + D1 + migrazioni (G6–G7), Turnstile (G8), rate limit distribuito (G9), privacy/retention (G10). Richiesta al revisore una sesta passata su build 16:43 (3D + tema).



### 18 dicembre, sera — revisione 6: chiusura F1/T1 e residui D1–D3 (build 17:13)

Sesta passata del revisore indipendente: **APPROVATO 9,3/10** (da 9,2; percorso 7,8 → 8,8 → 9,1 → 9,2 → 9,3), con 3D completata e tema chiaro/scuro verificati, 179/179 E2E del revisore sulla build 16:43. Due condizioni pre go-live (non bloccanti per la soglia) e tre residui documentali, chiusi subito:

- **F1 (lampo chiaro prima del JS in tema scuro)**: il fallback CSS copriva solo html; ora copre anche body (html:not([data-theme]) body) e index.html dichiara due meta theme-color con media (chiaro #9a3b26, scuro #161513), poi aggiornati dal JS (tutti i meta). Verificato con bundle ritardato 1,8 s e sistema scuro: a 500 ms data-theme assente, html e body rgb(22,21,19), meta scuro #161513, #root vuoto; a bundle caricato data-theme=dark, entrambi i meta #161513, stile Dark. Nuovo test «F1» in theme.spec (5×2).
- **T1 (toast 3D sopra l'attribuzione in colonna)**: in colonna il toast sale a bottom: 66px, sopra l'attribuzione (44 px + 14 px dal bordo). Misure: 568×320 toast 371–556 × 181–254, attribuzione 514–558 × 266–310 (gap 12), controlli 284–348; 768×1024 toast 478–756 × 903–958, attribuzione 708–752 × 966–1010 (gap 8); 844×390 toast 529–832 × 269–324, attribuzione 790–834 × 336–380 (gap 12); 1440×900 toast 1108–1428 × 779–834, attribuzione 1380–1424 × 842–886 (gap 8). Zero overlap con attribuzione, controlli, pannello; test colonna esteso (toast vs attrib e vs controlli, tablet e orizzontale).
- **D1–D3**: DEVELOPMENT_LOG aggiornato (via «Tema scuro non richiesto»); RELEASE_NOTES (via «Tema scuro non disponibile»); QA: intestazione e «Numeri verificati» a 17:13 (index-DPqREk0t.js, index-SM9sUAMk.css), F1/L1 ecc. aggiornati, run 11 181/181; chiarito che il tema usa solo fsm-theme (fsm.device.v1 è l'identificativo preesistente dei voti); documentato che Maiusc + trascina attiva il box-zoom MapLibre (zoom 15,2 → ~19), gesto di libreria non pubblicizzato in Info.
- **Build 17:13** (index-DPqREk0t.js 1.427.929 B, index-SM9sUAMk.css 109.884 B, precache 20 voci 2.239,5 KiB); suite completa **181/181 passed (4,7 min)**, 9 file; unit 15/15. Addendum del lead in MASTER_REVIEW.md (non modifica il verdetto del revisore: 9,3/10). Prossimo passo: pubblicazione (guida account in docs/PUBLICATION.md §0; restano G5–G10).



### 18 dicembre, sera — revisione 7: preparazione della pubblicazione (backend Cloudflare, Turnstile, notice, retention)

In attesa degli account GitHub/Cloudflare dell'utente, è stato preparato e verificato in locale tutto ciò che non richiede credenziali (cancelli G5–G10):

- **Worker + D1** (`functions/api/[[path]].ts`, `functions/_lib/core.ts`, `migrations/0001_init.sql`, `wrangler.toml`): stesso contratto API del server Node su D1 (voti con media/upsert/arrotondamento, segnalazioni, moderazione, cookie admin, errori JSON), hash SHA-256 con WebCrypto e salt in `impostazioni`, confronto a tempo costante dell hash del token admin. Aggiunta `wrangler@4.176.0` come devDependency.
- **Turnstile**: verifica server-side (`siteverify` con `TURNSTILE_SECRET_KEY`; token mancante/non valido 400, servizio non raggiungibile 503) e widget client (`src/lib/turnstile.ts` + `ReportForm`: compare solo con `VITE_TURNSTILE_SITE_KEY`, tema auto, token nel corpo, reset dopo l'invio, errori gestiti). Provato con le chiavi di test ufficiali Cloudflare: build di prova con site key `1x…AA` → token di 21 caratteri inviato nel `POST /api/reports` (hasToken true), segnalazione registrata, box rimosso, 0 errori console; poi `dist/` ricostruita **senza** site key (widget nascosto, 181/181 E2E invariati). CSP aggiornata in `public/_headers` e nel server Node (script/frame/connect verso `challenges.cloudflare.com`).
- **Rate limit distribuito**: tabella `rate_events` su D1 con finestra scorrevole: voti 40/ora per dispositivo, segnalazioni 6/ora per IP, login admin 10/15 min; verificato ai confini esatti. In locale `clientIp()` usa `x-forwarded-for` quando `cf-connecting-ip` è loopback (wrangler pages dev), mentre in produzione usa `cf-connecting-ip`.
- **Privacy/retention**: pulizia a 180 giorni su segnalazioni e `registro_admin`, 24 ore su `rate_events` (a ogni POST report e GET admin reports); il contatto facoltativo viene azzerato quando la segnalazione passa ad accepted/rejected; testo privacy in Info aggiornato.
- **Notice**: `scripts/build-third-party-notices.mjs` genera `THIRD_PARTY_NOTICES.txt` + copia servita (49 pacchetti con testi letti da `node_modules`, font OFL, dati OSM/OpenMapTiles/OpenFreeMap, foto Wikimedia; 100 kB), link in Info → Note legali.
- **Verifica Worker+D1**: `scripts/check-worker.mjs` (`npm run test:worker`) avvia `wrangler pages dev` con D1 locale e chiavi Turnstile di test, applica la migrazione, esegue 41 controlli e riavvia con la chiave «always-fail». Prima esecuzione 29/39: due bug reali nel test/ambiente (parse dell'id nella risposta; IP di default loopback che rendeva tutti i test lo stesso IP) corretti → **41/41**. Copre anche retention (riga con data 2025 rimossa dalla lista) e cancellazione del contatto.
- **Build finale 18:01**: `index-Bea6CQQO.js` (1.430.273 B), `index-U_YEg3oP.css` (110.020 B), precache 21 voci 2.242 KiB, `_headers`, `_routes.json`, `THIRD_PARTY_NOTICES.txt` in `dist/`. **E2E 181/181** (4,6 min), **Worker+D1 41/41**, unit 15/15. Nessun deploy, nessun DB remoto, nessun token.
- **Documenti**: QA revisione 7 (nuova §13 Backend Cloudflare; §9 con 41/41; §10 limiti; build 18:01), PUBLICATION (§0 guida account; §1.1 cosa è pronto; cancelli G5–G9 chiusi, G10 tecnico; Fasi E/F aggiornate), README, CHECKLIST (Fase 6/8, K riscritta), RELEASE_NOTES (sezione «Pronto per la pubblicazione»), DATABASE (sezione D1), EXTERNAL_SERVICES (aggiornamento), MASTER_REVIEW (addendum). Restano: account GitHub/Cloudflare (G2–G3), D1 remoto, widget Turnstile reale, segreti, deploy e verifiche post-deploy (`docs/PUBLICATION.md` §6).



### 18 dicembre, sera — revisione 8: CI, preflight di deploy e verifica del bundle Functions

- **Bundle di produzione delle Functions**: `wrangler pages functions build functions --outfile .tmp/functions-bundle.js` compila (110 kB) e contiene `siteverify`, `rate_events`, `segnalazioni`; aggiunto come controllo in `scripts/check-worker.mjs` → **41/41**.
- **`notices:check`**: `scripts/build-third-party-notices.mjs --check` non scrive nulla e fallisce se `THIRD_PARTY_NOTICES.txt` o la copia in `public/` non sono allineati all'output (49 pacchetti, 98 KB); usato anche dal preflight e dalla CI.
- **Preflight/deploy**: `scripts/deploy-pages.mjs` (`npm run deploy:preflight` / `npm run deploy:pages`): controlla notice, build, `database_id` D1 (non placeholder) e autenticazione wrangler; non stampa né salva segreti; ricorda `ADMIN_TOKEN`, `TURNSTILE_SECRET_KEY` e `VITE_TURNSTILE_SITE_KEY` e i passi post-deploy. Eseguito in locale: si ferma correttamente su «database_id D1 non impostato» con i 5 passi da seguire.
- **CI GitHub Actions**: `.github/workflows/ci.yml` (push/PR su `main`): `npm ci`, `test:unit`, `notices:check`, `build`, `playwright install --with-deps chromium`, `test:worker` (Worker+D1 locale) e `npx playwright test` (181). Nessun job di deploy: la pubblicazione resta esplicita (Pages Git integration o `npm run deploy:pages`). Il file non è stato eseguito su GitHub (all'epoca nessun repo remoto ancora); i comandi che esegue sono gli stessi verificati in locale.
- **Hardening body**: in `functions/_lib/core.ts` il limite di 8 KiB è applicato durante la lettura (rifiuto immediato su `Content-Length` eccessivo; altrimenti `reader.cancel()` appena si supera la soglia), non dopo aver letto tutto; aggiunto il controllo «body oltre 8 KiB -> 400» in `check-worker.mjs` → **41/41**.
- **Build**: ricostruita il 18/12 18:18 durante il preflight con gli **stessi hash** della 18:01 (`index-Bea6CQQO.js` 1.430.273 B, `index-U_YEg3oP.css` 110.020 B); E2E 181/181, Worker+D1 41/41, unit 15/15. Richiesta al revisore una revisione indipendente del backend/sicurezza/prontezza al deploy (§12 di `MASTER_REVIEW.md`).



### 18 dicembre, sera — revisione 9: rifinitura UI e chiusura R1–R3 (build 19:13)

Richiesta del committente: «da telefono le icone per selezionare le aule studio devono essere più grandi in modo da poterle cliccare con più facilità, inoltre migliora le transizioni e rendi la ui ancora più moderna». In parallelo, chiusi i rilievi R1–R3 della revisione indipendente (§12).

- **Segnaposto** (`MapCanvas.tsx`): `touchLike = (pointer: coarse) || innerWidth < 760`; telefono raggio 10,5 (13 selezionato), alone 16/21 (opacità 0,24), bordo 2,8, POI 6/2,2, etichette 11,5–15 px con offset 1,6; area di tocco **52×52** (`hitHalf` 26) con scelta del segnaposto più vicino; desktop invariato (7/9, alone 11/15, area 20×20). Verificato: 390 tocco a 25 px apre il più vicino; 1440 clic a 30 px non apre, al centro sì (`ui.spec.ts`).
- **Transizioni/UI**: foglio in vetro (`--glass-strong` + blur 24) con `--ease-spring`; pillola tabbar `tab-pop` + icona sollevata; segmentato con cursore scorrevole (`:has`, fallback senza); hover lift −2 px schede e −1 px pulsanti/icone con `--shadow-float`; ingresso scheda `detail-in` 340 ms + `hero-in` (zoom 1,05→1) + angoli hero 22 px + `rise-in` a cascata 45/90/135/180 ms; `dot-pulse`, `zoom-in` lightbox, `toast-in` con scala, barra voto animata; reduced-motion con `animation-delay: 0s`; reduced-transparency su `.sheet`.
- **Bug scuro trovato e corretto**: `.card-photo-empty` (8 sedi senza foto) aveva gradiente chiaro fisso e icona `--brick` schiarita → `1,8:1; ora token `--photo-empty-1/2/border` scuri, icona `#e08a6c` su `#33251e` → ≥ 4,5:1 (`5,5:1), misurato in `ui.spec.ts` sul CSS reale. La scansione precedente non lo vedeva perché lo script assumeva un fondo scuro.
- **R1**: IP admin solo come hash (`admin:<sha256(ip+sale)>`, helper `ipHashFor`) + `prune()` su login admin e voti; dump D1 (.sqlite/-wal/-shm) senza IP in chiaro.
- **R2**: `rateLimited` atomico (`INSERT … SELECT … WHERE COUNT < max`, `meta.changes`): 12 report paralleli → 6+6; 60 voti paralleli → 40+20; 12 login admin paralleli → 10+2 (misurati dal revisore).
- **R3**: tetto per rete 60/ora sui voti (40 device A + 20 device B → 429); resta dichiarato che `x-device-id` è scelto dal client.
- **R5–R10**: HSTS in `_headers`; notice nel precache (25 voci, link offline); cookie `fsm_admin` non autenticante (cookie-only → 401); fail-open senza secret testato; doc allineati (`ARCHITECTURE`, `PUBLICATION`, `QA`).
- **D2/privacy**: in Info aggiunta la trasparenza su hosting Cloudflare e Turnstile (IP pseudonimizzato; DB solo hash); rebuild 19:13.
- **Verifiche**: `test:worker` **47/47**; E2E **187/187** (10 file, 5,5 min, build 19:13; `ui.spec.ts` 3×2); unit 15/15; typecheck 0; contrasto chiaro 103/185/120/60/5 min 4,80, scuro idem min 6,32, 0 fail.
- **Build 19:13**: `index-CLmgq0QN.js` (1.431.022 B), `index-CGWfxoxb.css` (113.046 B), precache 24 voci 2.355,20 KiB.
- **Revisione indipendente §13**: **APPROVATO 9,4/10** (da 9,3): prodotto 9,4; R1–R3 chiusi e verificati; UI verificata; pubblicazione PRONTA con chiusure D1/D2 e commit 6 (fatte). O1–O3 dichiarati. Ancora nessun deploy: mancano account GitHub/Cloudflare (l'utente darà accesso a GitHub).



### 18 dicembre, sera — revisione 10: mappa colorata e 3D terracotta visibile (build 20:35)

Richiesta del committente: «continua a migliorare la parte 3d che non si vede nulla ed aggiungi dei colori alla mappa». La revisione 9 aveva già i segnaposto grandi e le transizioni, ma la mappa era quasi monocroma e gli edifici beige su fondo beige.

- **Palette colorata** (`public/map-style.json`, `scripts/build-map-style-dark.mjs` → `public/map-style-dark.json`): fondo `#f7f0e2`/`#101820`; acqua `#9fd0ec`/`#12465f`; parchi `#c3e0ad`/`#1a3a27` (boschi/prato/aree sportive in verde); aree colorate (ospedale `#f8dde1`/`#33222d`, scuole `#f7e7bd`/`#322b1c`, commerciale pesca); edifici 2D `#f0d6b4`/`#3d3229` con bordo `#d3a877`/`#5c4a38`; strade ambra `#f9d38f`/`#8a6a36` (principali), `#ffedc2`/`#5f5138` (primarie), secondarie/minori chiare; **POI colorati per categoria** con `match` su `class` (scuole/università `#c0563a`/`#f08a5f`, biblioteche `#2f7f93`/`#5fc3dd`, parchi `#4f9440`/`#7fd06a`, ospedale, ferrovia, musei, teatri, …); etichette colorate con alone (acqua, parchi, strade, POI, città); contrasto etichette calcolato 6,04–12,29 (chiaro) e 9,66–14,93 (scuro).
- **3D**: rampa terracotta `#fbe7c8 → #9c4a24` (chiaro, stop 8/16/28/42) e `#7a5236 → #f5b273` (scuro); altezza `max(7, render_height × 1,4)` (esagerazione verticale dichiarata, dati invariati); opacità 1; luce 1,0/0,9; cielo `#a9ccea` (orizzonte `#fff1dc`) / `#0a1524`; geometria invariata (184 edifici a 390, 276 a 1440, pitch 57°, zoom 15,2).
- **Misure a pixel** (screenshot reali, regione mappa; soglia terracotta tinta 8–42°, sat ≥ 0,30, v ≥ 0,45/0,35): pixel terracotta 2D 0,07–0,08% → 3D **16,7%** (390 chiaro), 10,5% (1440 chiaro), **44,6%** (390 scuro), 43,0% (1440 scuro); saturazione 2D→3D 0,154→0,299, 0,143→0,253, 0,225→0,523, 0,308→0,517. Prima: 3D 390 chiaro saturazione 0,174 con rampa beige.
- **Errore trovato in corsa**: la prima stesura aveva `light.intensity: 1.05` (massimo MapLibre = 1) → `validateStyleMin` 1 errore, mappa in stato «Mappa non disponibile»; corretto a 1,0 e aggiunto il controllo di validazione. Entrambi gli stili ora: 0 errori.
- **Test**: nuovo `tests/e2e/map-colors.spec.ts` (2 test × 2 = 4: colori/saturazione/tonalità/POI/contrasto etichette; 3D altezza/rampa/opacità + pixel 2D vs 3D su 390 e 1440, chiaro e scuro); `theme.spec.ts` aggiornato (fondo, acqua, rampe, cielo, luce); `sharp` aggiunto come devDependency. Nota: nei test il contesto `mobile` di Playwright ha `deviceScaleFactor 2` → screenshot 780×1688; `map-colors.spec.ts` forza `deviceScaleFactor: 1` e ritaglia in pixel reali (prima il ritaglio cadeva fuori mappa e dava saturazione 0,09).
- **Verifiche**: **191/191 E2E** (11 file, 5,9 min, build 20:35), `test:worker` 47/47, unit 15/15, typecheck 0; contrasto DOM 0 fail (min 4,80/6,32); `validateStyleMin` 0 errori; screenshot `.artifacts/restyle/rev10-{390,1440}-{light,dark}-{2d,3d}.png`; baseline `before10-*` e `after10-*`.
- **Build 20:35**: `index-E86WnR4X.js` (1.431.172 B, gzip 393.667), `index-CGWfxoxb.css` (113.046 B), map-style 60.471/60.462 B, precache 24 voci 2.355,20 KiB.
- **Docs**: QA revisione 10 (§5 etichette, §6 3D, §10 limiti, §11, §15 nuova), README, PUBLICATION, CHECKLIST, RELEASE_NOTES, BRAND, MAP_STYLE_NOTES, ARCHITECTURE, MASTER_REVIEW (verifica indipendente §15 in corso).



### 18 dicembre, sera — revisione 11: monumenti 3D modellati con Blender e resi con Three.js (build 21:50)

Richiesta del committente: «continua a migliorare il 3d serviti d programm per la modellazione 3d precisa».

- **Dati**: estratti OSM API 0.6 (due riquadri del centro, 18/12/2026) → `data/landmarks.json`: footprint reali (Castello relation 1549744 con cortile, 4 torri way 265042100/101/102/105, fossato relation 19456923; Duomo way 338822833; Diamanti way 324339626; Ragione way 1423037615 + Torre dei Ribelli way 1423037616; Municipale relation 4127725 con cortile + torri way 309055812/1421114485), altezze OSM dove presenti (21/23/18/34/30/29/26 m), stime dichiarate per mura Castello 19 m e Ragione 16 m.
- **Blender 4.2.3 LTS headless** (binario portatile in `.tmp/`, non versionato; documentato in `docs/LANDMARKS_3D.md`): `scripts/blender/build_landmarks.py` costruisce i modelli con `bpy` (pareti dai footprint, `tessellate_polygon` per coperture con fori, tetti a due falde/padiglione da OBB, merlature, torri, colonne, bugne a punta di diamante, cantonali, portali, rosone, cornici, finestre; 12 materiali PBR) → 5 GLB in `public/models/landmarks/` (23.700 tri, 1,60 MB) + `manifest.json` + sorgenti `models-src/*.blend` (4,5 MB). Script npm `models`.
- **Three.js 0.180 + GLTFLoader** in `src/lib/landmarks3d.ts`: custom layer MapLibre `landmarks-3d` (`renderingMode: "3d"`) aggiunto solo in 3D, rimosso in 2D; import dinamici (chunk `three.core` 370.768 B, `three.module` 330.760 B, `GLTFLoader` 44.267 B) esclusi dal precache (`globIgnores`) e messi in cache runtime (`fsm-3d-runtime`, `fsm-landmarks`); GLB non precachati; `MercatorCoordinate` + `rotateX(π/2)` + `defaultProjectionData.mainMatrix`; luci ambiente/direzionale/riempimento; `polygonOffset` -2; fallback con hook `window.__fsmLandmarks` (`ready`, `count`, `ids`, `error`, `setVisible`); Info aggiornata.
- **Debug non banale**: MapLibre 6 passa a `render(gl, options)` un oggetto (`CustomRenderMethodInput`) e non più la matrice nuda; `defaultProjectionData.mainMatrix` è column-major e va usata con `MercatorCoordinate` [0,1] (verificato confrontando `map.project` con il prodotto matrice: match esatto). Il primo test a pixel sembrava fuori posto per il rumore di caricamento tessere (on a 1,8 s vs off): attendendo 2,5 s e confrontando due frame "on" il rumore è 0 px e i modelli cadono sui punti proiettati. Nei test `mobile` Playwright ha `deviceScaleFactor 2` → forzato `deviceScaleFactor: 1`. Nel fallback il route di Playwright non intercetta le richieste del service worker → `serviceWorkers: "block"`.
- **Test**: `tests/e2e/landmarks3d.spec.ts` (2×2 = 4): layer/hook in 2D vs 3D, 5 modelli, layer custom 3d, differenza a pixel (3.412–3.716 px a 1440 e 2.576–2.763 a 390 a seconda di frame/timing; sonda QA/lead vs revisore §15; il test asserisce ≥1.600 / ≥800; on/on2 = 0; centroide entro 110 px; ≥80% entro 200 px; Castello ≥250 px; zoom 17,2: 74k/44,8k px; 390 scuro ≥900 px), GLB validati (magic/JSON/mesh/materiali/POSITION; torri 34+ m, Duomo 21, Diamanti 23, Ragione 26+, Municipale 30+; span 120 m; .blend presenti; totali coerenti), fallback. Suite **195/195** (12 file, 7,3 min, build 21:50); `test:worker` 47/47; unit 15/15; typecheck 0; contrasto DOM 0 fail (min 4,80/6,32).
- **Build 21:50**: `index-Dc6WxrSy.js` (1.434.606 B, gzip 395.150), `index-CctDZRzp.css` (113.208 B); precache 25 voci 2.365,53 KiB; GLB 1,60 MB; `models-src` 4,5 MB.
- **Altro**: notices rigenerate (49 pacchetti con three + bullet modelli ODbL); `docs/LANDMARKS_3D.md` nuovo; `BRAND.md` §4 corretto da logo-designer-2 (contrasto glifo misurato sui pixel: 5,40–6,77 chiaro; 4,16–5,16 scuro; logo esente 4,5:1, ≥3:1 grafico); README, QA (§16), PUBLICATION, ARCHITECTURE, CHECKLIST aggiornati; revisione indipendente finale in corso (§15).



### 18 dicembre, notte — revisione 12: credito dati senza cerchio «i» (build 22:11)

Richiesta del committente: «rimuovi questa parte (il cerchio con le i all'interno) che indica da dove sono state prese le mappe».

- **Vincolo**: il cerchio era il controllo attribuzione MapLibre; togliere l'attribuzione non si può (OSM ODbL + OpenMapTiles richiedono credito; OpenFreeMap va citata). Scelta: **niente cerchio e niente popup**, ma **riga statica sempre visibile** `.map-credit` con `© OpenStreetMap contributors · OpenMapTiles · OpenFreeMap` (3 link, `target=_blank rel="noopener noreferrer"`, `role="note"`, `aria-label="Fonti dei dati cartografici"`, 11 px, vetro, testo `--ink-soft`).
- **Codice**: `MapCanvas.tsx` — rimossi `AttributionControl` e `collapseAttribution` (resta `NavigationControl`); aggiunto il blocco `.map-credit`. `styles.css` — blocco `.map-credit` con posizione overlay (in basso a sinistra, 6 px sopra il foglio, `max-width: calc(100% - 74px)`, a ≥380 px `calc(100% - 14px)`, a ≤359 px `calc(100% - 70px)`) e colonna (in basso a destra, 14/12 px, `max-width: min(380px, calc(100% - 110px))`); nascosto in `data-map="loading"|"error"`; in overlay nascosto durante il toast 3D (`.app:has(.toast) .map-credit`), in colonna resta visibile (override `display: inline-flex`); rimossi gli stili del cerchio e l'icona scura; `prefers-reduced-transparency` aggiornato.
- **Posizioni misurate** (probe 15 viewport, scuro/chiaro): 390×844 → 10–360 × 523–544 (350×21); 320×568 → 10–260 × 248–284 (2 righe, 36 px); 360×640 → 10–296 × 304–340 (2 righe); 375 → 10–311 × 331–367; 400 → 10–360 × 479–500; 414 → 575–596; 430 → 611–632; 568×320 → 366–554 × 272–308; 768×1024 → 416–754 × 976–1012; 844×390 → 480–830 × 357–378; 1024×768 → 660–1010 × 735–756; 1440×900 → 1076–1426 × 867–888; 1920×1080 → 1543–1906 × 1047–1068. Nessuna sovrapposizione con controlli/zoom/intestazione/foglio/tabbar; `sheetTop` e header invariati (320→290, 360→346, 375→373, 390→550, 768/1440→231, 568×320→109).
- **Contrasto**: 9,3:1 chiaro (testo #4c443d su vetro #fffdfaf2 composto su carta #f8f4ed) e 10,2:1 scuro (#d2c9bc su #201e1bf2 su #161513); link stesso colore.
- **Test**: nuovo `attribution.spec.ts` (2×2 = 4): assenza di `.maplibregl-ctrl-attrib` / `-button`; riga visibile, 3 link con testi/URL esatti, target/rel, role/aria-label, contrasto ≥ 4,5:1, font ≥ 11 px, nessuna sovrapposizione in 5 configurazioni; toast 3D overlay (credito nascosto durante il toast e di nuovo visibile dopo; 0 sovrapposizioni), colonna 768 (credito visibile durante il toast), tessere bloccate (credito nascosto, credito nell'avviso con 3 link, nessun cerchio). Aggiornati `responsive.spec.ts` (credito al posto del cerchio: rimossa la verifica «cerchio 44×44 + popup»; tap target senza attribuzione; hit test sui link; overlap; errore) e `three-d.spec.ts` (selettori `.map-credit`; soglia larghezza ≥ 80; in overlay il credito lascia il posto al toast).
- **Build 22:11**: `index-DAwiBQOT.js` (1.434.917 B, gzip 395.150), `index-nb7mav37.css` (112.737 B, gzip 19.218), precache 25 voci 2.365,30 KiB; suite **199/199** (13 file, 7,4 min, run 17); worker 47/47; unit 15/15; typecheck 0; contrasto DOM 0 fail (mappa 103, dettaglio 185/120, Info 61, admin 5; min 4,80/6,32); `validateStyleMin` 0 errori.
- **Revisione indipendente §15** (master-reviewer-2, build 21:50): **APPROVATO 9,5/10** (da 9,4; percorso 7,8 → 8,8 → 9,1 → 9,2 → 9,3 → 9,4 → 9,5); 195/195 E2E anche nella run del revisore (5,9 min) e 47/47 worker; monumenti 3D, mappa colorata, fix 320–400 e Info verificati; pubblicazione PRONTA. D1 (solo doc) chiusi in questo commit: hash CSS storici in DEVLOG, `9,4` → `9,5` in CHECKLIST/PUBLICATION, nota su `DEVLOG:28` (è un orario del 17/12: la sezione va dalle 20:16 alle 22:56 del 17/12, non un refuso).
- **CI e §16**: run 8 (`7719052`), 9 (`3677380`) e 10 (`5ad80ba`) **verdi**; run 12–16 risolti come sopra; verifica indipendente §16 (build 22:11): **APPROVATO 9,5/10 confermato** (199/199 E2E, 13 file, 6,5 min nella run del revisore; 47/47 worker); commit fino a `5ad80ba`.

### 18 dicembre, notte — revisione 13: hardening pre-pubblicazione e audit indipendenti (build 19/12 00:03)

- **Audit indipendenti** (report in `docs/reviews/`): QA rev12 **9,5/10** (0 P0/P1/P2; P3); sicurezza **0 P0/P1**, 3 P2 (SEC-01/02/03), 14 P3; UX **8,2/10 con riserve** (3 P1, P2/P3); performance **0 P0** (P1 compressione GLB da verificare, thumbs, precache/icone, `_headers`, feedback 3D); monumenti 3D **6,5/10** (0 P0, 2 P1: maschera `building-3d` sui 5 monumenti e Diamanti sull'OBB 51,6×52 m invece del footprint OSM 1.016 m²; 4 P2, 6 P3; posizione/orientamento/scala 9/10, GLB 9/10).
- **SEC-01**: rate limit admin 10/15 min su **tutte** le rotte `/api/admin/*` (stesso bucket `admin:<ipHash>`), reset del bucket dopo un login valido, `ADMIN_TOKEN` ≥ 24 caratteri (Node allineato); worker **50/50** (3 nuovi check: limiter GET reports, token valido non bloccato, limiter moderazione).
- **SEC-02**: Info → Privacy riscritta (Cloudflare/Turnstile ricevono l'IP in chiaro; il DB conserva solo hash con sale: 24 h per il limite di frequenza, 180 gg nelle segnalazioni; voti anonimi con hash tecnico del dispositivo; cookie `fsm_admin`; titolare/contatti via issue GitHub); `RatingPanel` riscritto; Info → Accessibilità corretta (link del credito inline esenti da 44 px; niente «pulsante dell'attribuzione»; nessun testo informativo lungo in maiuscolo); «Da dove vengono i dati» con OpenMapTiles e OpenFreeMap; ordine del credito unificato anche in loading/errore.
- **SEC-04/06/07**: quota segnalazioni 6/ora consumata solo dopo validazione e Turnstile; cache in `public/_headers` (landmarks 30 gg, font 1 anno immutable, map-style 1 h, og-image 7 gg, notice 1 gg, favicon/apple-touch 7 gg); header di sicurezza anche su `/api/*` (CSP `default-src 'none'`, HSTS, `X-Frame-Options DENY`, `Referrer-Policy`, `Permissions-Policy`, nosniff) in `functions/_lib/core.ts` e `server/index.ts`.
- **UX P1**: ricerca tollerante (`foldSearch`: accenti, categorie, sinonimi «aula/sala/studio/posti»; «universita» → 18, «biblioteca» → 7, «dipartimento» → 9, «sede esterna» → 2, «via» → 15, «giurisprudenza» → 2, «castello» → 0); filtri coerenti Mappa/Aperto (categorie e ricerca su entrambe; su «Aperto» il chip «Aperto ora» è nascosto → 4 chip; il filtro persiste su Mappa; «Tutti» azzera; «Aperto ora» su Mappa è un toggle); nota POI Lidl ripulita; empty state «Aperto» invariato (nota UX P2: dopo le 22:00 l'empty è tagliato).
- **PERF**: miniature 160 px (`public/photos/*-160.webp`, 13 file, ~68 KB; `scripts/build-photo-thumbs.mjs` / `npm run photos:thumbs`; `thumb` in `venues.json`; 10 richieste in lista ~50 KB invece di ~409 KB); `preconnect` a `https://tiles.openfreemap.org`; `landmarks3d`: GLB con timeout 20 s + `parseAsync`, toast «Monumenti 3D non disponibili: la mappa resta in 3D con gli edifici.» in fallback; rimossa regola CSS morta del vecchio pulsante attribuzione.
- **Test e build 19/12 00:03**: nuovo `tests/e2e/hardening.spec.ts` (2×2 = 4); suite **203/203** (14 file, ~7,5 min, run 18 del lead); **50/50** worker; 15/15 unit; typecheck 0; contrasto DOM 0 fail (mappa 103, dettaglio 185/120, Info **65**, admin 5; min 4,80/6,32); `index-BIFatkVu.js` 1.437.900 B (gzip 396.058), `index-DXsYBLiJ.css` 112.323 B (gzip 19.006); chunk 3D invariati; precache **22 voci uniche ~2.611,10 KiB effettivi** (incl. 3 icone app ~249 KB; il log di build riporta 25 voci / 2.367,96 KiB per 3 duplicati e senza le icone del manifest).
- **Pubblicazione**: `scripts/cloudflare-publish.mjs` (`publish:check`/`publish:dry`/`publish`), `scripts/verify-deploy.mjs` (`publish:verify`), `docs/PUBLISH_RUNBOOK.md`; `publish:dry` ok senza auth; `verify-deploy` locale 21 PASS / 7 SKIP; `publish` esegue auth → D1 → migrazioni → Pages → Turnstile → segreti → build con site key → deploy → verify. G2 resta l'unico cancello aperto.
- **CI**: run 8, 9 e 10 (`5ad80ba`) **verdi**; run 12–16: flaky/side-effect 3D; run 17 (`87c6f11`) verde.
- **Numeri riconciliati**: on/off monumenti 3D a 1440 **3.412–3.716 px** e a 390 **2.576–2.763 px** a seconda di frame/timing (sonda QA/lead vs revisore §15; il test asserisce ≥1.600 / ≥800; on/on2 = 0).


### 19 dicembre, notte — revisione 14: punti salienti, via il Lidl e dentro i tre palazzi (build 19/12 00:03)

Richiesta del committente: «togli il lidl di via oroboni come punto saliente ed aggiungine altri più importanti».

- **Dati** (`data/venues.json`): rimossi il POI `lidl-oroboni` (subtype `servizi`) e la sua nota; aggiunti **Palazzo dei Diamanti** (Corso Ercole I d'Este 21), **Palazzo della Ragione** (Piazza Trento e Trieste) e **Palazzo Municipale** (Piazza Municipale 2), subtype `monumento`, note brevi, foto `null`; coordinate = **footprint OSM** dei modelli 3D (`data/landmarks.json`: 44.8421585/11.6210704, 44.835166/11.619504, 44.8363856/11.6188716; precisione «edificio»); ordine: Duomo, Castello, Palazzo dei Diamanti, Palazzo della Ragione, Palazzo Municipale, Stazione. Totale **6 POI** (era 4). Nessun Lidl in mappa né nei dati.
- **Effetto**: 5/5 monumenti sono POI con etichetta (prima 2/5); a zoom 14,5 etichette visibili per Palazzo dei Diamanti, Castello, Duomo (Ragione/Municipale per collisione compaiono zoomando); nessun Lidl tra marker/etichette (i filtri `poi-dot`/`poi-label` di OpenMapTiles non includono `shop`; verificato con `queryRenderedFeatures` attorno a via Oroboni). Marker/scheda POI invariati.
- **Test** (`hardening.spec.ts`): i POI vengono letti dalla sorgente GeoJSON `pois` (`serialize().data`) e devono essere esattamente i 6 nomi (ordinati, nessun Lidl); coordinate dei 3 palazzi identiche all'`origin` dei modelli 3D; note > 40 caratteri, indirizzi con «Ferrara», coordinate nel centro storico; 3 POI con foto e miniature `-160.webp` esistenti. Conteggio suite invariato: **203/203** (14 file, 7,4 min), worker 50/50, unit 15/15.
- **Build 19/12 00:03**: `index-BIFatkVu.js` (1.437.900 B, gzip 396.058), `index-DXsYBLiJ.css` (112.323 B, gzip 19.006), precache 22 voci uniche `2.611,10 KiB (log 25 voci / 2.367,96 KiB); GLB/chunk 3D invariati.
- **Docs**: QA §19 nuova + riga 42 + §18.4/§10, README (punti salienti, 6 POI), ARCHITECTURE (pois 6), CHECKLIST (riga 6 POI + revisione 14), DATA_SOURCES (coordinate POI), LANDMARKS_3D (nota etichette), PUBLICATION (commit/CI), RELEASE, MASTER addendum rev14; workflow CI etichetta 203.

### 19 dicembre, notte — revisione 15: redesign UI «Quiet map» (build 01:48)

Richiesta del committente: «migliora tutto il progetto in modo che non sembri ai generato, rendi la ui più semplice e le info non essenziali nascondile in sottogruppi o organizza meglio in generale la ui deve essere pulita».

- **Design review indipendente** (`docs/reviews/DESIGN_REVIEW_BEFORE.md`, 00:18–00:31, build 00:03): **6,5/10 prodotto, 5,5/10 «non sembra generato»**; tell misurati: header 226 px (26,8%) a 390, filtri su 2 righe (100 px), Info 10 sezioni/998 parole/5,74 schermate, dettaglio 3,16 schermate/325 parole, 20 `backdrop-filter`, 41 ombre, 12 gradienti, serif in 7 ruoli, micro-label 11 px uppercase con trattino, 18 pillole piene, card 105,8 px/~25 parole, «posti» non filtrati, POI sovrapposto a foglio/credito.
- **Design system v3** (`src/styles.css` riscritto, 772 righe; nuovi `src/styles-detail.css` 185, `src/styles-info.css` 121, `src/styles-admin.css` 193): token di colore invariati; superfici solide (0 blur sul foglio, 0 gradienti decorativi; ombre: 1 soft + sheet); terracotta solo CTA/barretta tab attiva; Inter per tutta la UI, Instrument Serif solo wordmark; 0 uppercase/letter-spacing/trattini; `.section-title` 17/650; raggi token 8/10/14/20/24/999 (forme 10/14/20/22); classi condivise `.group` (details/summary), `.segmented/.seg`, `.kv`, `.btn/.btn-primary/.icon-btn/.chip/.field/.notice/.actions/.empty/.pill` (pallino+testo, niente fondi colorati).
- **Mappa/elenco**: header 172 px a 390/375/400/412/414/430, 153 a 320 e a 360×640 (regola telefoni corti ≤640), 180 in colonna 768/1440, 109 in orizzontale 568×320; strip 378 px a 390 (era 324), 193 a 360×640 (era 174), 201 a 375, 334 a 400, 449 a 412, 430 a 414, 466 a 430, 137 a 320; sheetTop invariato; controlli/zoom overlay y=182, credito solido con posizioni invariate; brand-sub «Ferrara · sale studio»; titolo foglio «Sale studio» («Aperto adesso» su Aperto); posti filtrati (`shownSeats`); filtri 1 riga scorrevole (48 px, «Tutti» sticky a sinistra, niente mask fade; Tutti/Aperto ora in testa); card: foto 56 (50 a ≤359), titolo 16 (15 a ≤359), meta «Categoria · Via», foot pallino+stato/posti/distanza, 108 px a 320, ~111 a 360–430 e 1440, 131 a 768; prima card intera ovunque; tabbar con barretta terracotta in overlay e superficie tenue in colonna; POI: in overlay la scheda sostituisce il foglio (card 390×230 in y 552–782) e il credito resta visibile (y 523–544), in colonna card 320 sul lato mappa (1440: y 558–846) con credito visibile (y 867–888, bottom 54), in orizzontale 568×320 e a ≤359 il credito lascia il posto alla scheda; nessun doppio pannello.
- **Dettaglio**: hero 16:9 (223 px a 390; 560×339 a 1440), titolo Inter 28/650, 1 CTA «Indicazioni» + «Chiama»/«Sito», segmented 2 tab, Orari aperti (7 righe, oggi con pallino) + 5 sottogruppi chiusi (Dettagli degli orari, Spazi e servizi, Contatti, Dati e verifiche, Segnala un problema); scroll 390: 1,87 schermate (1.471/787 px) e 99 parole visibili (da 3,16/325); 1440: 1,78 (1.488/837); Valutazione: rating 36 Inter, barra 4 px, nota privacy verbatim.
- **Info**: 5 gruppi richiudibili (Come funziona aperto; Mappa, 3D e installazione; Dati, fonti e licenze; Privacy e dati personali; Accessibilità); a 390 prima apertura 714 px / 140 parole, pagina 1,49 schermate (1.168/782), 174 parole visibili; a 1440: 1,03 schermate (858/837); tutte aperte ≈850 parole; in colonna full-page (mappa nascosta, shell 760 centrata); footer 5 chip → 1 riga; testi privacy/WCAG/theme invariati. **Admin**: login card 420, toolbar chip In attesa/Tutte + Aggiorna, tabella → elenco a schede sotto 760 px, stati pallino+testo, azioni Accetta/Scarta, errori role=alert, token minimo client 24.
- **Test**: conteggio invariato 203 (14 file, 7,3 min); aggiornati `theme` (strip 378), `three-d` (378 + toast catturato all'apparizione: run CI 12–13 falliti per il toast perso su CI lenta; ora deterministico), `ui` (hover sobrio, placeholder piatto, foglio solido, tab), `responsive` (filtri a riga scorrevole, clip nella riga), `hardening` (apre i gruppi Info), `detail` (apre «Segnala un problema»); 50/50 worker, 15/15 unit, tsc 0.
- **Build finale 01:48** (dopo i fix P1/P2 della design review AFTER): `index-BaXruBPt.js` 1.439.349 B (gzip 396.390), `index-LwW9IeqT.css` 123.316 B (gzip 20.738); chunk 3D/GLB/map-style/miniature invariati; precache log 25 voci / 2.380,11 KiB; cache reale 22 voci uniche / 2.686.192 B = 2.623,2 KiB (incl. 3 icone 248.963 B); contrasto: mappa 85, dettaglio-info 174, dettaglio-rating 103, Info 68, admin 5; 0 fail; min 4,80/6,32.
- **Design review AFTER** (`docs/reviews/DESIGN_REVIEW_AFTER.md`, 00:47–01:48, build 00:46): **8,5/10 prodotto** (era 6,5), **8/10 «non-sembra-generato»** (era 5,5), **APPROVATO per la pubblicazione**, 0 regressioni funzionali/a11y; restano 3 P1 (mappa bassa su 360/320; reset filtri sticky; «Come funziona» 207 parole) e 2 P2 (credito nascosto col POI; igiene design system), più P3 opzionali. **Fix P1 applicati dopo l'audit: build 01:48** — header 360→153, strip 360→193, «Tutti» sticky e mask rimossa, «Installazione» in «Mappa, 3D e installazione»/«Come funziona» asciugata, credito visibile col POI; restano P2 #5 igiene e P3.
- **CI**: run 8, 9, 10, 11 (`f1316c6`, revisione 13) **verdi**; run 12 (`94adfb2`) e 13 (`63d6f73`, revisione 14) **falliti per il solo test `three-d`** (toast 2,8 s perso su CI lenta); run 14 (`72826fc`, redesign) **fallito** per un side effect React nel toggle 3D (`onThreeDChange`/toast chiamato dentro l updater di `setThreeD`, cioè durante il render: su CI il toast a volte non compariva; 4 test 3D), risolto in `a9e23b5` spostando gli effetti nel click handler; run 15 (`a9e23b5`) **fallito** ancora su 3 test 3D: il suggerimento (2,8 s) su CI lenta non era osservabile da Playwright; in `be3e7c3` il suggerimento 3D resta **6 s** (`showToast(text, 6000)`, avviso monumenti 4,5 s) e i test attendono fino a 15–16 s fotografando toast e riquadri all apparizione; run 16 (`be3e7c3`) **fallito** solo su `landmarks3d`: il suggerimento di 6 s era ancora nel frame 3D su CI lenta e spostava il centroide dei pixel diff (516 px vs soglia 120); in `87c6f11` i test pixel attendono la scomparsa del toast (timeout 16 s) prima di scattare; run 17 (`87c6f11`) **verde**. `three-d` 12/12, `responsive` 96/96, `attribution` 4/4, `landmarks3d`+`map-colors` 8/8 in locale; suite completa **203/203** (7,4 min) sulla build 01:48. Dettaglio fix: `MapCanvas.tsx` click handler `const next = !threeD; setThreeD(next); onThreeDChange?.(next);`; `App.tsx` `showToast(text, ms = 2800)` con 3D a 6000 ms; `three-d`/`responsive`/`attribution`/`landmarks3d`/`map-colors` con attese 14–16 s, snapshot e attesa fine suggerimento prima dei frame.

### Cosa non è stato fatto (e perché)

- Nessun test su hardware fisico né giudizio visivo umano: il modello non ha input immagini. Le scelte estetiche sono motivate da riferimenti, palette e misure; gli screenshot sono salvati per un controllo umano.
- Tema scuro: introdotto nella revisione 5 (automatico dal dispositivo + scelta manuale in Info); vedi revisione 6 per F1/T1.
- Code-splitting di MapLibre: non fatto per non rimandare la mappa; l'avviso di chunk > 500 kB resta documentato.
- Pubblicazione: non eseguita (manca solo l'autorizzazione Cloudflare del committente; GitHub è già fatto); percorso unico `npm run publish` (`docs/PUBLISH_RUNBOOK.md`), procedura e cancelli in `docs/PUBLICATION.md`.
- **P1/P2 aperti dagli audit (revisione 13)**: monumenti 3D (maschera `building-3d`, Diamanti sul footprint reale, ancoraggi portale/ponte: 6,5/10); UX P2 (mappa non protagonista su telefoni bassi, tap area link credito 15 px accettato come O1, empty «Aperto» tagliato, scoperta 3D, focus canvas); P3 sicurezza; compressione GLB da verificare post-deploy; 404.html/soft-404. Dettaglio in `docs/reviews/README.md`.
