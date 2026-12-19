# Design review BEFORE — UI attuale, tell «AI-generated» e piano di semplificazione

**Data:** 19/12/2026, 00:18–00:31 (Europe/Rome) · **Ruolo:** design reviewer indipendente (solo analisi, nessuna modifica a `src/`, `tests/`, `public/`, config).
**Build misurata:** `dist/` 00:03, `HEAD 63d6f73` (quella indicata dal lead). **Nota build concorrente:** mentre misuravo, `dist/` è stata ricostruita alle 00:27:55 con modifiche WIP del lead (`App.tsx`, `AppBar.tsx`, `VenueCard.tsx`, `StatusPill.tsx`, `styles.css`). Le misure di questo report sono sulla **baseline 00:03**; gli scatti/valori della build 00:27 sono separati in `.artifacts/design/during/` e `.tmp/design-review/during-extra.json`. Dove la WIP cambia qualcosa lo segnalo.
**Metodo e limite dichiarato:** il mio modello **non vede immagini**. Giudico da DOM, computed style, testi, geometria, conteggi, palette, contrasto e pixel-stat con `sharp`; ho salvato screenshot in `.artifacts/design/before/` (`dr-*.png` = baseline, 52 file) e dati in `.tmp/design-review/` (`baseline-results.json`, `extra.json`→`during-extra.json`, `pixels.json`). Nessun test su dispositivi fisici/Safari; admin autenticato simulato con route mock (dati finti); «Aperto» rilevato alle 00:30 (0 sedi aperte, 18 «Chiuso»).

---

## 1. Sintesi e verdetto

**La UI è curata ma «over-designed»: il problema non è il colore, è l'accumulo di micro-decisioni decorative e di densità.**

- **Non è satura:** nelle aree UI il 90–95% dei pixel è neutro caldo (S media 0,04–0,07); il terracotta copre **0,6–1,3%** dei pixel in appbar/foglio/pannello, 2,5% nel corpo dettaglio, 4,9% nell'hero, 8% nella mappa scura. La mappa colorata è identità e resta. Il tell è **l'accumulo**: 117 valori colore nel CSS (67 hex + 50 rgba), 90 custom property (6 inutilizzate), 41 dichiarazioni di ombra (19 valori distinti), 20 `backdrop-filter`, 12 gradienti, 6 radius token (14 forme), 7 pesi tipografici, 9 letter-spacing.
- **Il «AI look» è un cliché riconoscibile:** serif display + micro-label maiuscole 11 px con trattino terracotta + vetro ovunque + pillole a ripetizione + raggi/ombre incoerenti + copy lungo e autoreferenziale. Tutti misurati sotto (§3).
- **La gerarchia è schiacciata dall'header:** a 390×844 l'appbar occupa **226,3 px (26,8%)**, con i 5 filtri su **2 righe (100 px)**; il foglio parte a 550 e la mappa visibile è **323,7 px (38,4%)**; appbar+foglio+tabbar = **61,6%** dello schermo. A 1440 il pannello (420 px) ha un'appbar di **231,3 px (25,7%)** con i filtri ancora su 2 righe.
- **Info è un muro:** 10 sezioni, **998 parole / 6.543 caratteri**, 19 paragrafi, **0 richiudibili**, **5,74 schermate** a 390 e **5,11** a 1440 (dentro il pannello da 420 px, una colonna).
- **Dettaglio:** 3,16 schermate a 390 (2,99 a 1440), 6 sezioni piatte, 3 CTA + 2 link duplicati (Chiama/Sito), hero 219 px (484 px a 1440 = 54% della viewport).
- **Card:** 18 card, 105,8 px, ~25 parole ciascuna, 4–5 fatti (foto + 2 righe + pill + posti + orario + gestore), 18 pillole identiche «Chiuso» alle 00:30.

**Verdetto: 6,5/10 come prodotto, 5,5/10 come «non sembra generato». Con 4 interventi P0 (Info a gruppi, header/card, design token, dettaglio a gruppi) si arriva a un aspetto artigianale e a ~1,5–2 schermate in meno per Info e ~1 schermata in meno per il dettaglio, senza toccare identità, mappa, 3D, credito dati e funzioni.**

---

## 2. Inventario schermate (baseline 00:03, 390×844 salvo nota)

| Schermata | Struttura DOM | Testi visibili / densità | Interattivi | Pill/badge | Gerarchia |
|---|---|---|---|---|---|
| **Mappa+elenco** chiaro | `.appbar`(brand+search+chips) + `#map` + `.map-credit` + `.map-controls`(Locate/3D/FIT) + zoom + `.sheet`(grip+head+body, 18 `.card`) + `.tabbar` | 468 parole (appbar 24, foglio 417); 18 card × ~25 parole; 24,9% area testo | 37 (33 btn, 3 link, 1 input); 3 <44 px = link credito (inline, esenti) | 18 `.pill` + 6 `.chip` + 2 conteggi + credit = 25 forme 999px | h1 sr-only; brand-title 22 serif = sheet h2 22 serif (due titoli pari); sezioni 11 uppercase |
| **Mappa+elenco** scuro | idem | 468 parole; 24,9%; UI 91,5% scura; foglio 72% `#221111` | 37 | 18+6 | idem |
| **Mappa full** (Espandi) | foglio 226→782; mappa 0 px visibile | 466 parole; 37,3% | 34 | 18+6 | — |
| **Filtri** | chip «Biblioteca» premuto + ricerca «lettere» | 1 card; «Sale studio 1 luogo · 1.635 posti» (**posti non filtrati**) | 20 | 0 pill, 6 chip | — |
| **Vuoto** (0 risultati) | `.empty` | «0 luoghi · **1.635 posti**» + «Nessun risultato» | 20 | 0+6 | — |
| **Aperto** (00:30) | sheet «Aperto adesso» + empty + h3 «Chiuse o da verificare» + 18 card | 493 parole; 18 pill «Chiuso» | 36 | 18+5 | titolo «Aperto adesso» con 0 aperte e 18 chiuse sotto |
| **Scheda sede — Info** | `.detail` overlay: `.detail-head`(back/share/indicazioni) + hero 219 + title 28 serif + sub + status + 3 CTA + segmented + 6 `.section` + nota + «Torna alla mappa» | 325 parole; 3,16 schermate (2671 px); 6 titoli 11 uppercase; 76,1% area testo | 57 nel DOM (di cui 37 dietro); **nel dettaglio: 7 btn + 12 link + 1 summary**; 11 <44 (link inline/testo) | 4 pill (Chiuso, 68 posti, 3 sale, Climatizzata) | h1 28 serif → h2 **11 uppercase** (< body 15): livello visivo invertito |
| **Scheda — Voto** | segmented → RatingPanel | 142 parole; barra gradiente; nota privacy 56 parole | — | 0 | rating 36 serif |
| **Scheda — Segnala** | form aperto in fondo | 329 parole; 3,38 schermate | +2 input, 2 btn | — | — |
| **Scheda senza foto** | nessun hero; title a 20 px dal top | 90,9% area testo; 746 parole (incl. lista dietro) | 49 | 4 | — |
| **Scheda 1440** | hero 860×484 (54% di 900); title 36 | 325 parole; 2,99 schermate | — | 4 | — |
| **Info** | `.info-page`: head (brand 52 + h1 28 + sub) + 10 `.info-card` + footer 5 voci | **998 parole / 6.543 caratteri**, 19 paragrafi, 5 pill di stato, 9 link; 5,74 schermate; 25 elementi 11 px; 10/10 titoli 11 uppercase | 23 (11 btn, 12 link); 12 <44 (link inline) | 5 pill + 3 chip tema + 5 voci footer | h1 28 serif → 10 h2 11 uppercase |
| **Info 1440** | resta nel pannello 420, 1 colonna | 998 parole; 5,11 schermate (4278 px) | 23 | idem | idem |
| **Admin login** | `.detail` + `.admin-login` (356 px) | 25 parole; h1 «Moderazione» 28 serif, h2 «Accesso riservato» 22 serif | 3 | 0 | serif + lock 26 |
| **Admin autenticato** | 3 chip + `.table-wrap` > tabella 6 colonne `min-width:760` | 60 parole; tabella **760 px in 354 px** → scroll orizzontale; solo ~2,5 colonne visibili; Accetta/Scarta **fuori schermo** | 9 (7 btn, 3 chip) | 3 chip | — |
| **Admin 1440** | tabella 810 in wrap 812 | 60 parole; no scroll | 9 | 3 chip | — |
| **POI card** | `.poi-card` 366×248 a y522–770 | 42 parole; foto 62 + nome + via + nota 3 righe + CTA + credito foto | 4 nel card | 0 | **copre il foglio per 220/232 px e il credito dati**; due livelli sovrapposti |
| **Loading / lento / errore** | `.map-status` 273×63 a y481; errore 366×105 a y236–341 | «Caricamento…»/«Caricamento lento…» + credito 3 link; errore + «Dati:» + Riprova | 3 link + 1 btn (errore) | — | credito mostrato due volte (status + credit); `map-credit` nascosto in loading/errore |
| **PWA** | manifest `/manifest.webmanifest`, display standalone, theme-color `#9a3b26`; SW attivo, 2 cache, 29 voci; offline: app + 18 card + mappa ready, nessun avviso | — | — | — | nessun prompt install in-app: istruzioni solo in Info; CSS `.update-banner` morto |

---

## 3. Tell «AI-generated» — evidenza e misura

| # | Tell | Evidenza misurata (baseline 00:03) | Gravità |
|---|---|---|---|
| T1 | **Serif display + micro-label maiuscole + trattino decorativo** | 6/6 titoli sezione dettaglio e 10/10 Info sono `11px / 700 / uppercase / letter-spacing 1,32px` con `::before` brick 14×1,5 px; stessa ricetta su `.brand-sub` e `.table th` (0,09em). Serif Instrument usato in 7 ruoli (brand 22, sheet h2 22, detail 28/36, Info h1 28, rating 36, consent 22, admin h2 22) | **Alta** |
| T2 | **Pillole/badge a ripetizione** | Mappa: 18 `.pill` (tutte «Chiuso» alle 00:30) + 6 `.chip` + 2 conteggi + credit; 25 elementi con radius 999px + 19 pallini `.dot`; dettaglio: 4 pill; Info: 5 pill stato + 3 chip tema; Admin: 3 chip. La pillola è usata per stato, filtro, conteggio, azione («Espandi»), tag servizio | **Alta** |
| T3 | **Conteggi duplicati / contraddittori** | Baseline: brand-sub «Sale studio · 18 luoghi» + sheet «Dove studiare» + «18 luoghi · 1.635 posti»; filtro: «1 luogo · 1.635 posti» e vuoto «0 luoghi · 1.635 posti» (`totalSeats` su tutte le sedi, `App.tsx:260,348`); «Aperto adesso» + «0 sedi aperte» + «Chiuse o da verificare» + 18 «Chiuso» | **Alta** |
| T4 | **Vetro/blur ovunque** | 20 dichiarazioni `backdrop-filter` (5 filtri distinti, fino a blur 24 + saturate 170%); 8 elementi con blur visibili sulla mappa: zoom ×2, credit, 3 icon-btn, sheet (24/170%), tabbar (22/180%); 11 nel DOM con dettaglio aperto; fallback `prefers-reduced-transparency` necessario | **Alta** |
| T5 | **Ombre e raggi incoerenti** | 41 dichiarazioni `box-shadow`, **19 valori distinti**; sulla mappa 32 elementi ombreggiati con 6 ombre diverse; 8 ombre distinte su schermate chiare. Radius: 6 token (10/12/16/22/28/999) → 47 dichiarazioni, 14 forme, 12 raggi calcolati distinti su schermate chiare (incl. 28/22/16/12 composti, 2px, 50%) | **Alta** |
| T6 | **Gradienti decorativi** | 12 gradienti: CTA a 3 stop (`160deg cta-1→cta-2→cta-3`), icon-btn premuto a 3 stop, appbar a 3 stop, overlay hero doppio, detail-head, card-photo-empty, rating bar, maschere chips ×4. 9 elementi con gradiente visibili sulla mappa, 11 nel dettaglio | **Media** |
| T7 | **Info sterminata** | 10 sezioni, 998 parole, 6.543 caratteri, 19 paragrafi, 0 richiudibili, 5,74 schermate a 390 / 5,11 a 1440; 4 sezioni >100 parole: Privacy 204, Mappa e 3D 198, Dati 117, Accessibilità 107; «Aspetto» 40, «Installazione» 67, «Segnalare un errore» 26, «Note legali» 64. ~5 min di lettura | **Alta** |
| T8 | **Densità delle card / fatti ridondanti** | 18 card da **105,8 px**, ~25 parole; ognuna: foto 62 + titolo 1–2 righe + meta `gestore · via` (gestore lungo 65 char, troncato: «Università degli Studi di Ferrara — Sistema Bibliotecario di Ateneo · …») + pill «Chiuso» + «68 posti» + «Apre lunedì alle 09:00» (+ distanza): 4–5 fatti. Con 18 sedi il gestore è identico e ripetuto 18 volte; 18 pill tutte uguali | **Alta** |
| T9 | **Header e filtri invadenti** | Appbar 226,3 px (26,8% di 844): brand 38 + search 46 + chips 100 (5 chip su 2 righe) + padding; `Espandi` è un 6° chip dentro il foglio (duplica il grip). A 1440: appbar 231,3 px, chips ancora 2 righe; pannello 420 / mappa 1020. Mappa visibile a 390: **323,7 px (38,4%)** | **Alta** |
| T10 | **Micro-testi 11 px e uppercase** | 11 px: 29 elementi visibili sulla mappa (18 pill, 3 tab, 3 link credito, 2 separatori, brand-sub, «3D», «FIT»), 11 nel solo dettaglio (6 titoli + 4 pill + credito hero), 25 in Info (10 titoli + 5 pill + credit + 3D/FIT + tab); `.tab` 11 px; 10 titoli uppercase in Info, 6 nel dettaglio, 1 brand-sub. 7 pesi (400/500/550/600/640/650/700); 9 letter-spacing distinti | **Alta** |
| T11 | **Gerarchia semantica invertita** | `h2` = 11 px uppercase; body = 15 px; h1 = 28 serif. In mappa nessun h1 visibile (sr-only) e brand 22 serif = sheet h2 22 serif. Info: h1 28 → h2 11 | **Media** |
| T12 | **Palette ipertrofica e alias** | 67 hex + 50 rgba = **117 letterali**; 90 custom property (6 inutilizzate: `--brass*`, `--brand-1/2/3/cream`); stesso colore con 3–4 nomi (`--brick-dark` = `--brand-3` = `--cta-3` = `--cta-hover` = `#7a2c1b`; `--brick` = `--brand-2` = `--cta-2`; `--brick-deep` = `--cta-active`); 5 coppie stato + 3 sfondi stato + 7 terracotta + `--photo-empty*`; su schermata chiara: 10 colori testo, 18 sfondi, 5 bordi; scura: 11/18/5. CSS morto: `.stars`, `.update-banner` | **Media** |
| T13 | **Coreografia e micro-animazioni** | 8 `@keyframes` (tab-pop, dot-pulse infinito, detail-in, hero-in 620 ms, rise-in a cascata 5×45 ms, fade-in, zoom-in, toast-in) + hover `translateY(-2px)`, active `scale(.94/.96/.97)`, drop-shadow sul logo. Reduced-motion è rispettato, ma è decorazione | **Media** |
| T14 | **Copy lungo, autoreferenziale, ripetuto** | «progetto indipendente / non ufficiale» in 4 punti (Info «Che cos'è», «Note legali», footer, fondo dettaglio) + «senza pubblicità/tracciamento»; «Accessibilità» (107 parole) si autodichiara conforme WCAG; «Mappa e vista 3D» (198 parole) descrive Blender, glifi, watchdog; privacy ripetuta in Info + RatingPanel + ReportForm + consenso; disclaimer 4 volte in dettaglio («Gli orari sono quelli pubblicati…», «Posizione geografica…», nota finale) | **Media** |
| T15 | **Doppio lessico di stato / azioni duplicate** | «Aperto adesso» vs «Chiuse o da verificare» vs pill «Chiuso» vs «Apre lunedì…»; dettaglio: «Indicazioni» in top bar (icona) + CTA + link; «Chiama» e «Sito» come CTA **e** come link in Contatti; «Torna alla mappa» + back; «Espandi» + grip | **Media** |
| T16 | **POI sopra il foglio** | `.poi-card` 366×248 (y 522–770) copre il foglio (550–782) per 220/232 px e il credito dati (523–544); z-index 30 vs sheet 5. Due layer sovrapposti, non integrati | **Media** |
| T17 | **Admin non progettato per il telefono** | Tabella 760 px in wrap 354 px → scroll orizzontale; Accetta/Scarta fuori schermo; 6 colonne; 3 chip (di cui «Aggiorna» azione); login 356 px con serif 22 e lock 26 | **Media** |
| T18 | **Emoji/icone decorative** | Nessuna emoji (solo «⋮» nel testo Android e «×» clear): non è un tell qui. Icone custom coerenti, ma 12 icone diverse nel dettaglio + 5 nel footer Info + logo: rumore visivo | **Bassa** |

*Nota:* il tell «terracotta ovunque» **non** regge sui pixel (0,6–2,5% aree UI); regge sui **motivi**: brand, CTA in gradiente, trattino dei titoli, link, tab attiva, focus, barra rating, righe «oggi», bordo hero. Ridurre i motivi, non l'identità.

---

## 4. Proposta di redesign — pagina per schermata (prima → dopo)

### (a) Mappa + elenco — «una cosa importante: dove studio adesso, quanto è lontano»

| Elemento | Prima (00:03) | Dopo | Imp. | Effort | Rischio |
|---|---|---|---|---|---|
| Brand | logo 34 + «Ferrara Study Map» 22 serif + sub 11 uppercase «Sale studio · 18 luoghi» | logo 28 + wordmark 20; **nessun conteggio** nel brand; sub solo «Ferrara · sale studio» o niente | Alto | S | Basso (`brand-sub` 3 hit) |
| Ricerca | 46 px, ok | 44–46 px invariata (funzione + test) | — | — | — |
| Filtri | 5 chip su 2 righe (100 px) + chip «Espandi» nel foglio | **1 riga 44 px**: toggle «Aperto ora» + categorie in **riga scrollabile** con fade (già CSS ≤359/orizzontale) senza «Tutti» (o reset «×» quando attivo). Alternativa: «Aperto ora» + «Categoria ▾». `Espandi` rimosso: grip + tap | Alto | M | **Medio-alto** (chips 32 hit/4 file, «Tutti» 10, «Aperto ora» 9, «Biblioteca» 27) |
| Sheet head | «Dove studiare» + «18 luoghi · 1.635 posti» + chip Espandi | **un solo titolo** («Sale studio» o «Dove studiare») + **un solo conteggio**; se filtro attivo, posti dei soli risultati o solo «N luoghi» (fix `totalSeats`); grip/tap al posto di Espandi | Alto | S | Medio |
| Card | 105,8 px: foto 62, titolo, meta `gestore · via`, pill, posti, orario, (distanza) | **~88–92 px**: foto 52–56, titolo 15/16 600 (max 2 righe), meta `Categoria · Via`, foot: pill short + posti (+ distanza). Gestore e «Apre lunedì alle 09:00» → solo dettaglio (WIP 00:27 già in questa direzione). Prima card intera a peek 232, seconda ~35 px visibile | Alto | S | Basso (`card-meta` 1 hit; `card-facts` 0) |
| Controlli mappa | Locate + 3D + FIT (168 px) + zoom + credit 350×20,8 | Locate + 3D (108 px); «FIT» rimosso o icona 44 px con aria-label «Inquadra tutte le sedi»; zoom e credit invariati (credito dati = identità/vincolo) | Medio | S | Basso |
| Conteggi/empty | «0 luoghi · 1.635 posti» | «Nessun risultato» + reset filtri 1 tap; «0 luoghi» senza posti | Medio | S | Basso |
| Aperto (0 aperti) | Titolo «Aperto adesso» + 18 card chiuse | Titolo «Aperto adesso» con conteggio «0 sedi aperte»; sezione «Chiuse o da verificare (18)» con conteggio; eventualmente lista chiusa richiusa | Medio | S | Basso |

**Geometria attesa a 390×844:** appbar 226,3 → **~154 px** (brand 32 + gap 8 + search 44 + gap 8 + chip 44 + padding 18) → mappa visibile 323,7 → **~396 px (+72 px, 46,9%)**; **sheetTop resta 550** e peek 232 invariati (il foglio è ancorato dal basso: `tabbar 62 + peek 232`), prima card intera garantita (~90 px in 133 px di body). Chrome 61,6% → ~52,5%. Per 2 card intere servirebbe peek ≥268: **non** consigliato (sposterebbe sheetTop e ridurrebbe la mappa); va bene «1 intera + accenno della 2ª».

### (b) Dettaglio sede — «una cosa importante: è aperto? quando? come ci arrivo»

Struttura consigliata (dall'alto): **hero** → **titolo + sottotitolo** → **riga stato** (pill + «Oggi 09:00–19:00» / «Apre lunedì alle 09:00») → **1 CTA primaria «Indicazioni»** + icona condividi in top bar → **fatti chiave** (posti · sale · accessibilità · Wi-Fi; oppure dentro il gruppo Spazi) → **tab «Informazioni | Voto»** → **4 gruppi richiudibili**.

| Elemento | Prima | Dopo | Imp. | Effort | Rischio |
|---|---|---|---|---|---|
| Hero | 16:9 = 219 px a 390; 484 px a 1440 (54% di 900) | 180–200 px a 390; **max 300–320 px** a 1440; senza foto: nessuno spazio vuoto, titolo subito (già ok). Hero scrim singolo | Medio | S | Basso |
| Top bar | back + condividi + indicazioni (3 icon-btn con blur) | back + condividi; indicazioni solo CTA (niente doppione) | Medio | S | Basso |
| Azioni | 3 CTA (Indicazioni, Chiama, Sito) + Chiama/Sito ripetuti in Contatti | **1 CTA** «Indicazioni»; Chiama/Sito solo in Contatti (o Chiama come secondaria se c'è telefono); «Torna alla mappa» = link testuale in fondo, non btn | Alto | S | Medio (`Indicazioni` 1, `Chiama` 1, `Torna alla mappa` 3) |
| Tabs | «Informazioni | Valutazione» (54 px) | «Informazioni | **Voto**»; stessa struttura/ID; rating: barra solida, nota privacy 56 parole → 1 riga + link a Info/Privacy (142 → ~90 parole) | Medio | S | Basso (`Valutazione` 6 hit) |
| Sezioni | 6 sezioni piatte, tutte aperte: Orari 515, Spazi 215, Servizi 264, Contatti 433, Dati 258, Segnala 194 px | **4 gruppi**: 1) **Orari** (aperto; tabella 7 gg + oggi + validità/fonte/festivi; nota difformità 1 riga); 2) **Spazi e servizi** (chiuso; summary «68 posti · 3 sale · Wi-Fi sì · Accessibilità sì»; stanze + servizi); 3) **Contatti** (chiuso; summary «Via Quartieri 8 · 0532 293617»); 4) **Fonti e segnalazioni** (chiuso; fonti+date, crediti foto, geolocalizzazione, «Segnala un problema» con form collassato, nota legale 1 riga) | Alto | M | **Medio-alto** (test detail/a11y: contenuti in `<details>` non `toBeVisible`; `Orari` 2, `Contatti` 2, `Informazioni` 2) |
| Footer | nota legale 45 parole + btn «Torna alla mappa» | 1 riga «Progetto indipendente · non ufficiale Unife · dati dalle fonti citate» (o solo in Info) + link «Torna alla mappa» | Medio | S | Basso |

**Effetto atteso:** 3,16 → ~2,2 schermate; 6 → 4 titoli; 325 → ~270 parole; CTA 3 → 1; rimossa la tripla duplicazione Indicazioni/Chiama/Sito. A 1440 la prima schermata mostra hero (≤320) + titolo + stato + CTA + inizio Orari, invece di hero 484 + titolo. Accessibilità: `<details>/<summary>` nativi (focus, tastiera, screen reader) oppure `button[aria-expanded]` + `region`; titoli 17 px sans 600 (niente uppercase/trattino); target 44 px.

### (c) Info — da 10 sezioni a **5 gruppi richiudibili** (solo «Come funziona» aperto di default)

**Header:** h1 28 serif + sub; **controllo tema (Automatico / Chiaro / Scuro) spostato nell'header, sempre visibile** (44 px, `aria-pressed`) → non si perde in un gruppo chiuso e i test `theme.spec` restano semplici. Footer 5 voci → **1 riga**: «v1.1.0 · dati al 15/12/2026 · Europe/Rome · nessun tracciamento · foto con licenza libera».

| Gruppo (default) | Contenuto (da → a) | Parole |
|---|---|---|
| **1. Come funziona** (aperto) | «Che cos'è» (75→60) + «Come si leggono gli stati» (67→45; 5 pill + testo breve) | ~105 |
| **2. Dati, fonti e licenze** (chiuso; summary «Fonti, data di consultazione, licenze») | «Da dove vengono i dati» (117→80) + link fonti (7) + «Note legali» (64→45) + THIRD_PARTY_NOTICES | ~140 |
| **3. Mappa, 3D e app** (chiuso; summary «Mappa, monumenti 3D, installazione») | «Mappa e vista 3D» (198→90: 3D, ruota, 5 monumenti, riduci movimento, errore/Riprova) + «Installazione sul telefono» (67→35) | ~130 |
| **4. Privacy e accessibilità** (chiuso; summary «Voto anonimo, log, cookie, WCAG») | «Privacy» (204→110: hash voto, hash IP 24 h/180 gg, Cloudflare/Turnstile, titolare) + «Accessibilità» (107→30: 44 px, AA, focus, riduci movimento, «Non indicato») | ~145 |
| **5. Segnalazioni e contatti** (chiuso; summary «Come segnalare un errore») | «Segnalare un errore» (26→18) + link a GitHub issue | ~25 |

**Effetto atteso:** 998 → **~550–600 parole**; 6.543 → ~4.000 caratteri; apertura iniziale **~1,1–1,2 schermate** (solo G1 + header + footer), tutte aperte ~3,2–3,5 schermate (da 5,74). Su 1440: ~2,4 schermate se resta 420; **~2,0** se in tab Info il pannello si allarga a 640–720 px con griglia a 2 colonne (oppure Info overlay 860 px come il dettaglio) — P1. Contenuti legali/privacy **non rimossi**, solo raggruppati (restano nel DOM, indicizzabili). Rischio test: `info-card` 6 hit/2 file, `info-page` 9/3, «Privacy» 4, «Aspetto» 1; i test che verificano visibilità di sezioni chiuse vanno aggiornati (aprire il gruppo o verificare contenuto nel DOM).

### (d) Admin — «una cosa importante: moderare in fretta»

- **Login:** card 356 → ~280 px; h2 sans 20–22 600 (non serif); lock 20; copy 2 frasi → 1 («Inserisci il token amministrativo. Resta solo in questa scheda.»).
- **Autenticato, mobile (<760):** **niente tabella** → lista di card: riga 1 «Sede · data» + pill stato; messaggio su 2–3 righe; contatto (o «—»); azioni **Accetta / Scarta** affiancate, 44 px, sempre visibili. Zero scroll orizzontale. Filtri: segmented «In attesa (2) | Tutte (3)» + «Aggiorna» come icona 44 px (non 3ª pillola). «Esci» in header.
- **Desktop:** tabella **4 colonne** (Sede, Messaggio, Stato, Azioni) con data sotto la sede e contatto sotto il messaggio; 44 px; oppure la stessa lista-card a 2 colonne. 6→4 colonne.
- **Empty:** «Nessuna segnalazione in attesa» + «Le nuove segnalazioni compariranno qui» (ok).
- **Effetto:** niente scroll orizzontale a 390; azioni raggiungibili; 6→4 colonne; 3→2 controlli toolbar. Effort M, impatto medio, rischio basso-medio (`table` 20 hit/3 file, `Accetta` 7/3; admin gira su progetto mobile e desktop → aggiornare test mobile se si passa alla lista).

### (e) POI — integrarlo nel foglio

Oggi `.poi-card` (248 px) galleggia sopra il foglio e copre credito dati e lista. Proposta: al click su un POI il **foglio** mostra il contenuto POI (head: «Punto di interesse» + chiudi; body: foto 62, nome, via, nota, CTA «Apri nelle mappe», credito foto) e la lista resta sotto nello stesso layer; oppure card ancorata **sopra** il foglio ma con il foglio ridotto a peek e il credito riposizionato. Impatto medio, effort M, rischio basso (`poi-card` 0 hit nei test; verificare test mappa/click).

---

## 5. Design system minimo (target)

| Area | Prima (00:03) | Dopo (target) |
|---|---|---|
| **Colori** | 67 hex + 50 rgba = 117 letterali; 90 prop; 10–11 colori testo + 18 sfondi + 5 bordi per schermata; alias tripli | **~21 token per tema** (42 totali), nessun hex fuori da `:root`: base 3 (`paper`, `surface`, `surface-2`) + testo 3 (`ink`, `ink-soft`, `muted`) + linee 2 + accento 3 (`accent #9a3b26`, `accent-strong #7a2c1b`, `accent-soft #f7ebe4`; CTA = accent pieno) + stati 8 (4 fg + 4 bg, `expired` = `unknown`) + 1 ombra + 1 scrim. Cartografia e stati restano quelli verificati (contrasto 6–8:1) |
| **Tipografia** | Inter + Instrument Serif in 7 ruoli; 7 pesi; 9 dimensioni (11,13,15,16,17,22,28,36 + responsive); 9 letter-spacing; 3 regole uppercase; 8 keyframes | **Inter per tutta la UI**; Instrument Serif solo **wordmark** e **titolo pagina** (dettaglio/Info h1) = 2 ruoli. Scala **6**: 13 / 15 / 17 / 20 / 24 / 30 (rating 32 Inter 600 tabular). Pesi **3**: 400/500/600. Uppercase: **0**. Letter-spacing: 0 e −0,01em sui titoli. **13 px minimo** (via gli 11 px: pill, credit, tab, meta, label). Gerarchia: h1 30 serif → sezione 20/17 Inter 600 → body 15 → meta 13 |
| **Radii** | 6 token → 14 forme | **3**: 8 (input, thumb, icon-btn, bottoni), 16 (card, foglio in alto, modali), 999 (pill, chip, toggle). Composti derivati |
| **Ombre** | 4 token + 10+ one-off; 41 dichiarazioni, 19 valori; 32 elementi ombreggiati sulla mappa | **1**: `--shadow-pop: 0 8px 24px -12px rgba(32,27,23,.28)` solo per foglio, POI, toast; card/bottoni/chip/input/search/segmenti: **solo bordo 1 px**. ≤4 elementi ombreggiati |
| **Vetro** | 20 dichiarazioni, 5 filtri; 8 elementi blur visibili | **2**: foglio e tabbar, `blur(16px)` senza `saturate`; controlli mappa, credit, zoom, toast, status: superficie piena. Fallback reduced-transparency già presente |
| **Gradienti** | 12 | **2–3 funzionali**: scrim hero/top-bar, maschera riga chip scrollabile. CTA, icon-btn, rating, empty, appbar, detail-head: tinta piatta |
| **Spaziature** | 10 valori sparsi (10,11,13,14,18,22,26…) | Scala **4/8/12/16/24/32**; padding pagina 16; gap sezioni 24; card 12; touch 44 invariato |
| **Movimento** | 8 keyframes, cascate e hover lift | **1–2**: fade 160–200 ms; nessun `rise-in`, `hero-in`, `tab-pop`, `dot-pulse`; reduced-motion invariato |
| **Igiene** | `.stars`, `.update-banner` morti; 6 var inutilizzate; `--brass*` | Rimossi; ogni token usato almeno una volta; 1 solo file CSS con sezioni per componente |

**Principio guida — «una cosa importante per schermata»:** Mappa = *dove studio adesso e quanto è lontano*; Dettaglio = *è aperto? fino a quando? come ci arrivo*; Info = *cos'è e quanto fidarmi*; Admin = *moderare*. Tutto il resto è secondario, raggruppato o in una riga. **Non** aggiungere nuovi componenti: togliere, accorpare, ridurre.

---

## 6. Cosa NON toccare e vincoli

**Identità (non negoziabile):** nome «Ferrara Study Map»; logo/tessera `BrandMark` (gradiente terracotta, glifo crema), favicon, icone PWA, og-image; terracotta `#9a3b26` come accento e carta calda; wordmark serif (ruolo brand); **mappa colorata** e palette cartografica (`public/map-style*.json`, `src/lib/mapStyle.ts`, `MARKER_PALETTES`); **monumenti 3D** (5 GLB, Three.js, layer); fotografie e crediti (Wikimedia, credit hero/lightbox/«Crediti della foto»); **credito dati** OSM/OpenMapTiles/OpenFreeMap (3 link, testi, target, `target=_blank`, esenzione inline 44 px); testi `THIRD_PARTY_NOTICES`.

**Funzioni (non negoziabili):** ricerca tollerante (accenti/sinonimi); filtri coerenti Mappa/Aperto; voto anonimo 0–10 (un voto/dispositivo, hash); segnalazione (form, Turnstile, 180 gg); admin (login/token/session, moderazione, rate limit); PWA (manifest, SW, offline, theme-color, update); tema auto/chiaro/scuro + persistenza; geolocalizzazione + consenso; lightbox (focus trap, Esc, ritorno focus); route hash `#/mappa`, `#/aperto`, `#/info`, `#/sede/<id>`, `#/admin`; `window.__fsmMap`.

**Vincoli misurati/verificati:** WCAG 2.2 AA contrasto ≥4,5:1 (stati 5,26–8,18:1; non cambiare i colori di stato senza ricalcolo); target ≥44 px tranne link credito inline; **320–430 px senza overflow orizzontale** (baseline 390: `overflowX=0`; durante: 320 e 430 `overflowX=0`); **prima card intera** nel foglio a peek; **sheetTop invariato** dove possibile (390×844: 550, peek 232; il nuovo header non lo sposta); `prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast: more`, print; **203 E2E** (mobile/desktop/API) da aggiornare **solo** se cambia struttura.

**Accoppiamento test (grep su `tests/e2e/*.spec.ts`):** chips 32 hit/4 file, «Tutti» 10/5, «Aperto ora» 9/2, «Biblioteca» 27/8, `info-card` 6/2, `info-page` 9/3, `table` 20/3, `admin-login` 3/1, «Valutazione» 6, tema 21/3, «Torna alla mappa» 3, «Orari» 2, «Contatti» 2, «Informazioni» 2, «Privacy» 4. Basso rischio selettori: `.section-title` 0, `#tab-info/#tab-rating` 0, `Dove studiare` 0, `card-facts` 0, `poi-card` 0. → **Filtri, Info e Admin sono i punti che richiedono più aggiornamenti di test; il dettaglio è il più economico nonostante il cambio di struttura.**

---

## 7. Priorità, sequenza e parallelizzazione

| Priorità | Intervento | Impatto | Effort | Rischio test/a11y |
|---|---|---|---|---|
| **P0.1** | **Info**: 5 gruppi richiudibili, trim 998→~600, footer 1 riga, tema in header, (desktop: pannello largo/2 colonne) | Alto | M | Medio (`info-card`, «Privacy», «Aspetto», theme) |
| **P0.2** | **Mappa**: appbar 226→~154 (filtri 1 riga), via conteggi duplicati, fix «posti» filtrati, sheet head unico, card 106→~90, rimozione Espandi/FIT | Alto | S-M | Medio-alto (chips/Tutti/Biblioteca) |
| **P0.3** | **Design token**: via uppercase+trattino; radii 6→3; ombre 41→1; blur 20→2; gradienti 12→2–3; palette 117→~21/tema; 11→13 px; CSS morto; movimiento | Alto | M | Basso-medio (ingombri, contrasto, sheetTop) |
| **P0.4** | **Dettaglio**: 4 gruppi (Orari aperto), 1 CTA, hero ridotto, dedupe Chiama/Sito/Indicazioni, nota legale 1 riga | Alto | M | Medio-alto (visibilità, `Orari`/`Contatti`/`Torna alla mappa`) |
| **P1.1** | **Info desktop**: pannello 420→640–720 in tab Info (2 col) o overlay 860 | Medio-alto | M | Medio (layout 1440) |
| **P1.2** | **Filtri**: riga scrollabile o menu «Categoria ▾»; «Tutti» come reset | Alto | M | Alto (test filtri) |
| **P1.3** | **Admin**: card-list mobile, tabella 4 col desktop, toolbar 2 controlli, login semplificato | Medio | M | Basso-medio (`table` 20) |
| **P1.4** | **POI** dentro il foglio (o foglio ridotto) | Medio | M | Basso |
| **P1.5** | **Aperto**: conteggio «Chiuse (N)», empty, titolo coerente | Medio | S | Basso |
| **P2.1** | **Loading/errore**: un solo blocco coerente col credito, niente doppio credito; stato lento | Basso | S | Basso (`map-status` 16 hit) |
| **P2.2** | **Copy**: 1 solo disclaimer (Info «Note legali»), dettaglio 1 riga; via autoelogio WCAG; privacy in 1 punto | Medio | S | Basso |
| **P2.3** | **Dettagli**: FIT/3D, riga «Installa app» in Info, rimozione `.update-banner`/`.stars`, dark più neutro (`#221111` 72% del foglio) | Basso | S | Basso |

**Sequenza consigliata (una sola penna su `styles.css` per evitare conflitti):**
1. **Lead/P0.3 + P0.2** per primi (token/CSS + AppBar/BottomSheet/VenueCard): sono la base visiva e sbloccano gli altri; congelare classi e token, poi misurare a 320/390/430/1440 (prima card, sheetTop, overflow, contrasto).
2. **In parallelo, dopo il congelamento dei token:** agente Info (P0.1, `InfoPage.tsx` + blocco CSS dedicato), agente Dettaglio (P0.4, `VenueDetail.tsx`/`RatingPanel.tsx`/`ReportForm.tsx` + blocco CSS), agente Admin+POI (P1.3/P1.4, `AdminPage.tsx`/`PoiDetail.tsx` + blocco CSS), redattore copy (P2.2, testi legali/privacy rivisti). Il lead integra i blocchi CSS in `styles.css` (o assegna blocchi disgiunti con marcatori) e tiene `App.tsx`/`AppBar`/`BottomSheet`.
3. **QA/E2E in parallelo** (agente test): aggiornare i selettori solo dopo freeze strutturale (priorità: filtri/chips, Info gruppi, dettaglio accordion, Admin mobile), poi giro completo 203 E2E + contrasto DOM + 44 px + 320/360/390/430/768/1440 chiaro/scuro + PWA/offline. Non lanciare build finché non è pronta la struttura.
4. **Verifica finale** (lead/reviewer): confronto misure before→after (appbar, map%, card, schermate Info/dettaglio, n° pill/blur/ombre/colori, 11 px, uppercase), screenshot before/during/after, e nessuna regressione su identità/credito/3D/PWA.

**Rischi principali:** (1) nascondere contenuti legali/privacy: raggruppare con `<details>`/accordion, **non** rimuovere; (2) test `toBeVisible` su contenuti ora chiusi (Info, dettaglio, Admin mobile); (3) 11→13 px e padding: ricalcolare prima card intera e `sheetTop`; (4) riduzione palette: non toccare i colori di stato e ricalcolare i contrasti (oggi 0 fail); (5) filtri: la riga scrollabile deve restare raggiungibile da tastiera e con «Tutti» equivalente; (6) build concorrente: la WIP 00:27 ha già ridotto brand-sub/card/heading/token — **non duplicare** il lavoro, ripartire da lì; attenzione a 320×568 dove nella WIP la prima card risulta 131 px con 118 px visibili (da verificare, `during-extra.json`); (7) «Aperto» dipende dall'ora: a 00:30 0 aperte/18 chiuse, quindi la lista sembra tutta «Chiuso» — non è un bug ma va progettata anche per quel caso.

---

## 8. Allegati

- Screenshot baseline: `.artifacts/design/before/dr-*.png` (52; mappa 390/1440 chiaro/scuro, full, filtri/vuoto, aperto, dettaglio + scroll 390/1440 + rating + report + senza foto, Info + scroll 390/1440, admin login/auth 390/1440, POI 390/1440, loading/lento/errore, offline) + scatti del lead `map-390-*.png`, `info-*.png`, `detail-*.png`, `admin-390.png`, `aperto-390.png`.
- Build 00:27 (WIP, non confrontabile 1:1): `.artifacts/design/during/dr-{map-320,map-430,info-320-top,info-430-top,filter-result-390-*,filter-cat-390-*}.png`.
- Dati: `.tmp/design-review/baseline-results.json` (32 scenari, DOM+computed+geometria), `pixels.json` (sharp), `extra.json`→`during-extra.json` (metriche scoped, evidenze testi, 320/430), `audit.mjs`/`extra.mjs`/`pixels.mjs` (riproducibili).
- Nessuna modifica a `src/`, `tests/`, `public/`, configurazioni; nessun commit; nessuna build eseguita.
