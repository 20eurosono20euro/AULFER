# Ferrara Study Map — identità visiva e marchio

Documento di riferimento per il marchio e il sistema visivo introdotti nel restyling del 18 dicembre 2026 e aggiornati con il design language v3 «Quiet map» (revisione 15, 19/12/2026).

## 1. Concept

Il marchio unisce i due elementi che definiscono il prodotto: **il libro** (sale studio, biblioteche, ateneo) e **il segnaposto** (mappa, orientamento).

Un libro aperto visto di fronte: le due pagine si alzano verso la costola centrale, poi si chiudono in basso in una punta — la punta di un segnaposto. La costola scende fino alla punta e un piccolo foro circolare, in alto, richiama il foro di un pin cartografico. Il risultato è un glifo unico, simmetrico, leggibile a 16 px, che non usa il classico pin generico né lo scudo universitario.

La tessera è un quadrato arrotondato in gradiente terracotta, richiamo ai mattoni e ai tetti di Ferrara; il glifo è color crema, lo stesso tono della carta dell'interfaccia.

## 2. Costruzione geometrica (viewBox 64 × 64)

| Elemento | Geometria |
| --- | --- |
| Tessera | `rect 0 0 64 64`, `rx=15`; gradiente lineare da `#b54c31` (alto sinistra) a `#9a3b26` (55%) a `#7a2c1b` (basso destra); bordo interno a 1,1 px bianco al 16% |
| Pagine | `M32 21.6 C28 18 21.2 15.8 15.8 16.4 L21.6 33.4 L32 50.6 L42.4 33.4 L48.2 16.4 C42.8 15.8 36 18 32 21.6 Z` |
| Foro del segnaposto | cerchio `cx=32 cy=28.4 r=2.7`, ricavato con maschera |
| Costola | tratto verticale `M32 33.4 V46.8`, larghezza 2,6, estremità arrotondate, ricavato con maschera |
| Righe di testo | due tratti simmetrici a 1,4 px, terracotta `#8a3420` al 50%, sopra le pagine |

Il foro e la costola sono **ritagli in maschera** (`mask`), non forme sovrapposte: il glifo funziona quindi sia sulla tessera (i ritagli mostrano il gradiente) sia in monocromia (`variant="mono"`, colore `currentColor`, ritagli trasparenti).

## 3. Palette

| Ruolo | Colore | Uso |
| --- | --- | --- |
| Terracotta (primario) | `#9a3b26` | Marchio, azioni primarie, accenti, focus (6,33:1 su carta, 6,83:1 su superficie) |
| Terracotta scuro | `#7a2c1b` | Gradienti, hover, testi su fondo chiaro |
| Terracotta profondo | `#5e2014` | Pressione dei pulsanti primari |
| Terracotta tenue | `#f7ebe4` | Sfondi di stato attivo, tab selezionata, righe del giorno |
| Carta | `#f8f4ed` | Fondo dell'app |
| Superficie | `#fffdfa` | Schede, pannelli, campi |
| Inchiostro | `#201b17` | Testo principale (15,57:1 su carta) |
| Inchiostro tenue | `#4c443d` | Testo secondario (8,70:1 su carta) |
| Grigio caldo | `#756a60` | Testo terziario e etichette (4,80:1 su carta) |
| Linea | `#e9e0d5` | Bordi, separatori |
| Verde aperto | `#17603f` su `#e6f1e9` | Stato «Aperto» (6,52:1) |
| Ambra | `#7a5200` su `#fbf0d8` | «Chiude presto» (6,12:1) |
| Grigio chiuso | `#675e56` su `#efe9e1` | «Chiuso» (5,26:1) |
| Blu ardesia | `#47546a` su `#edf0f5` | «Da verificare» / «Orario scaduto» (6,70:1) |

Valori ricalcolati con la formula WCAG il 18/12/2026 (inchiostro 15,57:1 su carta; inchiostro tenue 8,70:1; grigio caldo 4,80:1 su carta e 5,19:1 su superficie; bianco su terracotta 6,94:1; gradiente dei pulsanti primari: minimo 6,00:1 su `#a8432b`; crema del logo `#fbf4e6` su terracotta 6,34:1 e su `#b54c31` 4,75:1, coppie di colori; il contrasto percepito del glifo, misurato sui pixel del gradiente, è in §4). La palette cartografica (terra, acqua, parchi, edifici, strade) è documentata in [`research/map/MAP_STYLE_NOTES.md`](../research/map/MAP_STYLE_NOTES.md) ed è coordinata a questi stessi toni.

### Palette del tema scuro

Il tema scuro (automatico dal dispositivo o forzato da Info) ridefinisce gli stessi token; nessun componente ha colori propri. Verifiche: `docs/QA.md` §11.

| Ruolo | Chiaro | Scuro | Note |
| --- | --- | --- | --- |
| Terracotta (accento, focus, stelle) | `#9a3b26` | `#e08a6c` | nel tema scuro è il **testo/icona**; le CTA restano terracotta scura |
| Terracotta link / hover | `#7a2c1b` / `#5e2014` | `#f0a184` / `#f7b9a1` | link e testi attivi |
| Terracotta tenue | `#f7ebe4` | `#3a241c` | tab attiva, righe del giorno, sfondi tenui |
| CTA (pulsanti primari, 3D attivo) | `#a8432b → #9a3b26 → #7a2c1b` | **invariati** | testo bianco: 6,94–9,53:1 |
| Carta / superficie / superficie 2 | `#f8f4ed` / `#fffdfa` / `#f3ede4` | `#161513` / `#201e1b` / `#282520` | fondo app, schede, campi |
| Inchiostro / tenue / grigio caldo | `#201b17` / `#4c443d` / `#756a60` | `#f3ede3` / `#d2c9bc` / `#a99e90` | 15,7 / 10,2 / 6,32:1 su superficie |
| Linea / linea forte | `#e9e0d5` / `#d9ccbc` | `#3a352e` / `#4a443b` | bordi e separatori |
| Aperto / chiude presto / chiuso / da verificare | `#17603f` su `#e6f1e9` · `#7a5200` su `#fbf0d8` · `#675e56` su `#efe9e1` · `#47546a` su `#edf0f5` | `#7ad6a8` su `#173327` · `#f2c46b` su `#392e15` · `#c9c0b4` su `#2b2824` · `#a9bdd9` su `#1e2937` | 7,80 / 8,18 / 8,16 / 7,68:1 |
| Tessera del marchio | `#b54c31 → #9a3b26 → #7a2c1b` | `#c96243 → #b24a30 → #983c26` | il simbolo resta crema `#fbf4e6` (4,16–5,16:1 sui pixel del glifo, tema scuro; vedi §4) |

La mappa ha una variante chiara e una scura complete: chiaro fondo `#f7f0e2`, acqua `#9fd0ec`, parchi `#c3e0ad`, edifici `#f0d6b4` con bordo `#d3a877`, strade ambra `#f9d38f` (principali) e `#ffedc2` (primarie), POI colorati per categoria, etichette colorate con alone chiaro (contrasto 6,04–12,29:1); scuro fondo `#101820`, acqua `#12465f`, parchi `#1a3a27`, edifici `#3d3229`, strade `#8a6a36`, POI luminosi per categoria, etichette crema con alone `#1a1916` (9,66–14,93:1), segnaposto `#4fca93/#e7ae4b/#b3aa9e/#93aac9` con bordo `#171614`. Edifici 3D in terracotta (`#fbe7c8 → #9c4a24` chiaro; `#7a5236 → #f5b273` scuro) con rampa per altezza. Dettagli in `docs/QA.md` §15 e `research/map/MAP_STYLE_NOTES.md`.

## 4. Varianti e file

| File | Contenuto | Note |
| --- | --- | --- |
| `src/components/icons.tsx` → `BrandMark` | Componente React con `size` (default 32) e `variant` (`"tile"` \| `"mono"`) | Usato in `AppBar` (34 px) e `InfoPage` (52 px) |
| `public/favicon.svg` | Marchio su tessera, 64 × 64, SVG ottimizzato | Favicon e sorgente per la generazione delle PNG |
| `public/favicon-32.png` | 32 × 32 | Fallback favicon |
| `public/icons/icon-192.png` | 192 × 192, angoli trasparenti | Manifest PWA (`purpose: any`) |
| `public/icons/icon-512.png` | 512 × 512, angoli trasparenti | Manifest PWA (`purpose: any`) |
| `public/icons/icon-maskable-512.png` | 512 × 512, fondo pieno, glifo al 76% | Manifest PWA (`purpose: maskable`); glifo entro l'80% centrale |
| `public/apple-touch-icon.png` | 180 × 180, fondo pieno | iOS aggiunge il proprio arrotondamento |
| `public/og-image.png` | 1200 × 630 | Anteprima social: marchio + wordmark + payoff |

Generazione: `npm run icons` (richiede Chromium Playwright). Lo script `scripts/generate-icons.mjs` renderizza il marchio a partire da `public/favicon.svg`.

### Variante chiara e variante scura

L'interfaccia supporta **tema chiaro e tema scuro** (predefinito: automatico dal dispositivo, con scelta in Info → Aspetto). Il marchio è progettato per funzionare su entrambi i fondi:

- **Su fondo chiaro**: tessera con gradiente terracotta `#b54c31 → #9a3b26 → #7a2c1b` e simbolo crema `#fbf4e6` (contrasto misurato sui pixel del glifo: **5,40–6,77:1**).
- **Su fondo scuro**: la tessera si schiarisce in `#c96243 → #b24a30 → #983c26` per staccare dal fondo `#161513`/`#201e1b`; il simbolo resta crema (contrasto misurato sui pixel del glifo: **4,16–5,16:1**). Il cambio è automatico tramite i token `--brand-1/2/3`; non serve un file diverso.
- **Monocromatico**: la variante `mono` (`currentColor`) funziona su qualsiasi fondo scegliendo il colore del testo (es. crema su scuro, inchiostro su chiaro).

Le forchette di contrasto sono misurate direttamente sui pixel del gradiente coperti dal glifo, non sulle singole stop: sono quindi i valori reali percepiti (mediana 6,13:1 nel tema chiaro, 4,71:1 nello scuro; campione 512 × 512 con PIL). Il marchio è un elemento grafico: WCAG 2.2 §1.4.11 richiede almeno 3:1 e la condizione è rispettata in entrambi i temi; la soglia 4,5:1 di §1.4.3 vale per il testo e non si applica a un logo, che ne è esente. Il minimo di 4,16:1 del tema scuro riguarda pochi pixel del glifo (circa il 5% dei pixel sta sotto 4,30:1), nel punto più chiaro della tessera.

Favicon, icone PWA e immagine Open Graph restano nella variante chiara: sono elementi di sistema che non seguono il tema della pagina (limite dichiarato in `docs/QA.md` §10).

## 5. Regole d'uso

- Dimensione minima del marchio su tessera: **16 px** (favicon); nell'interfaccia non scende sotto 26 px.
- Spazio di rispetto: almeno 1/4 del lato della tessera su tutti i lati.
- Non ruotare, non deformare, non cambiare i colori del glifo o del gradiente, non aggiungere ombre interne.
- Il wordmark «Ferrara Study Map» è composto in **Instrument Serif** (400) con il sottotitolo in **Inter** maiuscolo spaziato; non è un tracciato separato, così resta selezionabile e traducibile.
- Sul fondo carta il marchio può avere una lieve ombra (`drop-shadow` 2 px) per staccare dalla mappa; non usare ombre portate pesanti.

## 6. Tipografia

| Font | Licenza | File | Uso |
| --- | --- | --- | --- |
| **Inter** (variabile, 100–900) | SIL Open Font License 1.1 — `public/fonts/OFL-Inter.txt` | `public/fonts/inter-latin-var.woff2` (48 KB, subset latino) | **Tutta la UI** (revisione 15): titoli, sezioni, testi, numeri, etichette, pulsanti, dati |
| **Instrument Serif** (400, normale e corsivo) | SIL Open Font License 1.1 — `public/fonts/OFL-InstrumentSerif.txt` | `public/fonts/instrument-serif-latin.woff2` (21 KB), `instrument-serif-latin-italic.woff2` (22 KB) | **Solo wordmark del marchio «Ferrara Study Map»** (revisione 15; prima anche titoli e valutazione) |

I font sono **auto-ospitati** (nessun CDN, nessuna richiesta a terze parti), con `font-display: swap` e preload dei due file principali in `index.html`. La licenza OFL consente l'uso e la ridistribuzione; i file di licenza sono serviti in `public/fonts/`.

La gerarchia (revisione 15): **Inter per tutto**, con h1 28/650, `.section-title` 17/650, corpo 15, meta 13; **Instrument Serif solo per il wordmark**. Niente uppercase, letter-spacing o trattini decorativi; il corsivo serif non è usato nell'interfaccia corrente (file pronto per usi editoriali futuri).

### Scala tipografica (chiusa, 8 dimensioni)

| Token | Valore | Uso |
| --- | --- | --- |
| `--fs-11` | 0,6875 rem (11 px) | Sottotitolo del marchio, etichette dei tab, pillole, crediti, intestazioni di tabella, titoli di sezione, etichetta «3D» |
| `--fs-13` | 0,8125 rem (13 px) | Testi secondari brevi (`tiny`), metadati delle card, fatti, chip, contatore del foglio, avvisi, toast, celle di tabella |
| `--fs-15` | 0,9375 rem (15 px) | Corpo dell'interfaccia (`small`), titoli delle card, pulsanti, voci di orari/servizi/sale, controlli segmentati |
| `--fs-16` | 1 rem (16 px) | Solo campi di input e ricerca (evita lo zoom automatico su iOS) |
| `--fs-17` | 1,0625 rem (17 px) | Sottotitolo della scheda, enfasi (`empty strong`), testi introduttivi |
| `--fs-22` | 1,375 rem (22 px) | Titoli del foglio, del marchio, finestre modali e login |
| `--fs-28` | 1,75 rem (28 px) | Titolo della scheda su telefono, titolo della pagina Info |
| `--fs-36` | 2,25 rem (36 px) | Numero della valutazione, titolo della scheda su desktop (≥ 1200 px) |

La radice cresce a 16,5 / 17,5 / 18,5 px su schermi ≥ 1600 / 2000 / 2400 px, così l'intera scala si adatta ai monitor grandi. All'interno della mappa, la riga statica di credito `.map-credit` usa 11 px (il minimo della scala; nessun cerchio «i» né controllo attribuzione MapLibre).

### Raggi (revisione 15)

Token ridotti: `--radius-xs` 8 px, `--radius-sm` 10 px, `--radius` 14 px, `--radius-lg` 20 px, `--radius-xl` 24 px, `--radius-pill` 999 px; forme effettive 10/14/20/22 px + `50%` (cerchi, punti di stato, avatar): 9–10 raggi distinti, da 12. Nessun raggio ad hoc.

## 8. Design language v3 «Quiet map» (revisione 15, 19/12/2026)

Richiesta del committente: «migliora tutto il progetto in modo che non sembri ai generato, rendi la ui più semplice e le info non essenziali nascondile in sottogruppi o organizza meglio in generale la ui deve essere pulita». La design review indipendente (`docs/reviews/DESIGN_REVIEW_BEFORE.md`) misura la baseline 00:03: **6,5/10 prodotto, 5,5/10 «non sembra generato»**; l'AFTER (`DESIGN_REVIEW_AFTER.md`, build 00:46) dà **8,5/10 prodotto, 8/10 «non-sembra-generato»**, APPROVATO con 3 P1 e 2 P2; i P1 e il credito con POI sono applicati nella build finale 01:48. **Il marchio e la palette non cambiano**: logo, tessera, crema, terracotta e token di colore restano quelli delle sezioni 1–4 (test contrasto verdi).

| Aspetto | Prima (rev. 9–14) | Dopo (rev. 15 «Quiet map») |
| --- | --- | --- |
| Tipografia | Serif display in 7 ruoli (marchio, titoli, valutazione); micro-label 11 px uppercase con trattino terracotta | **Inter per tutta la UI** (h1 28/650, `.section-title` 17/650, corpo 15, meta 13); **Instrument Serif solo wordmark**; 0 uppercase, 0 letter-spacing, 0 trattini decorativi |
| Superfici | Vetro/blur (20 `backdrop-filter`), 12 gradienti decorativi, 41 ombre | **Superfici solide** (0 blur sul foglio, 0 gradienti decorativi); ombre: **1 soft + sheet**; hairline `--line` |
| Accento | Terracotta su pillole, bordi, etichette, gradienti | **Terracotta solo su CTA e barretta della tab attiva**; stati come pallino+testo (niente fondi colorati) |
| Forme | 6 token, 14 forme, 12 raggi; pillole piene 999 px (18 in mappa) | Token 8/10/14/20/24/999; forme 10/14/20/22 + `50%`; **0 pillole piene**; classi condivise `.group`/`.segmented`/`.kv`/`.btn`/`.chip`/`.field`/`.notice`/`.actions`/`.empty`/`.pill` |
| Gerarchia e densità | Header 226 px (26,8%), filtri su 2 righe, Info 10 sezioni/998 parole/5,74 schermate, dettaglio 3,16 schermate | Header 172 px (390), 153 (320 e 360×640), 180 (colonna), 109 (orizzontale); filtri 1 riga; Info 5 gruppi/1,49 schermate (174 parole visibili); dettaglio 1 CTA + 5 sottogruppi/1,87 schermate (99 parole) |
| Componenti | Card 105,8 px/~25 parole; tabella admin 760 px con scroll; POI sopra foglio+credito | Card 108–131 px, foto 56, meta «Categoria · Via», posti filtrati; admin a schede sotto 760 px; POI senza doppio pannello, credito visibile |

**Regole d'uso v3**: un solo accento terracotta per schermata (CTA primaria o barretta tab); niente decorazione senza funzione; i contenuti secondari stanno in `<details>`/`.group` (Orari e «Come funziona» restano aperti); i testi legali/privacy non vengono rimossi, solo raggruppati. Dettagli e misure in `docs/QA.md` §20, `docs/ARCHITECTURE.md` §«Redesign UI «Quiet map»», `docs/reviews/DESIGN_REVIEW_AFTER.md`.

## 7. Proprietà

Il marchio è un lavoro originale realizzato per questo progetto (geometria e gradienti definiti in questo repository); non deriva da loghi di terzi né da marchi dell Università degli Studi di Ferrara. Il progetto non è un servizio ufficiale dell'ateneo.

## 9. Revisione 17 — rifiniture UI (19/12/2026)

Aggiornamenti al design language v3 senza cambiare palette né logo: **titolo del foglio «Dove studiare»** (prima «Sale studio»; brand-sub «Ferrara · sale studio» invariato; su «Aperto» resta «Aperto adesso»); **12 px** su `.brand-sub`, etichette `.tab` e `.map-3d-label` (nuovo token `--fs-12`; credito/legale/FIT restano 11 px; header invariato 172/153/180/109); empty state ricerca/filtri con scheda tenue e pulsante 44 px «Azzera ricerca e filtri»; «Aperto adesso» con 0 sedi in blocco compatto + heading «Chiuse o da verificare»; focus ring terracotta sul canvas; igiene token/CSS (rimossi 19 token chiaro / 16 scuro non usati e la regola morta `.update-banner`; i 32 token letti dai test di contrasto restano invariati); micro-polish (`::selection` terracotta tenue, anelli focus, hover, `text-wrap: balance`, `scrollbar-color`). Geometrie e contrasto invariati (0 fail; min 4,80 chiaro / 6,32 scuro). Dettagli in `docs/QA.md` §22.

## 10. Revisione 18 — legenda, riapertura, icona Inquadra (19/12/2026)

- **Legenda della mappa**: dialogo solido (nessun blur; card `--surface`, radius-lg, shadow-2, sfondo attenuato) con 8 righe e i colori della mappa: stati delle sedi da `MARKER_PALETTES` (verde/ambra/grigio/azzurro), parchi `#c3e0ad`/`#1a3a27` e acqua `#9fd0ec`/`#12465f` da `MAP_AREA_COLORS` (allineati a `map-style*.json`), monumenti/POI, posizione, vista 3D. Testi `--ink`, `--ink-soft`, `--muted` su `--surface`: contrasto ≥ 4,80.
- **Riapertura in «Aperto adesso»**: «Apre lunedì alle 08:00» in `.card-next` (testo secondario `--ink-soft`, grassetto leggero, ellissi), al posto della distanza; i posti restano.
- **Icona «Inquadra tutte le sedi»**: `FitIcon` al posto del testo «FIT» (coerenza con le altre icone dei controlli); controlli mappa = 4 (posizione, 3D, inquadra, legenda), `aria-label` invariate.
- Palette, logo, tipografia e token restano quelli delle sezioni 1–9 (nessun token aggiunto/rimosso oltre a `--fs-12` della revisione 17).
