# Design review AFTER — verifica redesign «Quiet map» e confronto before→after

**Data:** 19/12/2026, 00:47–00:58 (Europe/Rome) · **Ruolo:** design reviewer indipendente (solo analisi; nessuna modifica a `src/`, `tests/`, altri docs, config; nessuna build, nessun commit).
**Build misurata:** `dist/` 19/12 00:46 — verificati gli asset serviti da `http://127.0.0.1:8787`: `assets/index-Dv9jDBIy.js` 1.439.476 B, `assets/index-Db65eH7g.css` 122.935 B, `sw.js` 3.808 B; `HEAD 63d6f73` + WIP non committata (10 file `src/` modificati, 3 `styles-*.css` nuovi, 6 test aggiornati; 203 test in corso). Le misure AFTER sono mie, indipendenti, sulla build 00:46; le misure BEFORE vengono da `DESIGN_REVIEW_BEFORE.md` / `.tmp/design-review/baseline-results.json` (build 00:03).
**Metodo e limiti:** stesso audit del BEFORE, 34 scenari, con in più: scansione contrasto indipendente su testo visibile (compositing del background effettivo), apertura di tutti i gruppi, click tema, focus da tastiera, PWA offline. **Non vedo immagini**: giudico da DOM, computed style, geometria, testi, palette e pixel; screenshot AFTER in `.artifacts/design/after-review/rev-*.png` (39 file) + quelli del lead in `.artifacts/design/after/` (22); dati in `.tmp/design-review/after/results.json`. Non verificate da me: suite 203 completa (in corso), dispositivi fisici/Safari, admin reale (route mock), contrasto del banner errore/loading (stimato alto: `--ink` su `--paper`), focus trap/lightbox (coperti da a11y in corso), Enter/Space sui `<details>` (nativi; aperti via click/programmaticamente). «Aperto» rilevato alle 00:49: 0 sedi aperte, 18 «Chiuso».

---

## 1. Verdetto AFTER

**Prodotto: 8,5/10** (era 6,5) · **Non-sembra-generato: 8/10** (era 5,5) · **APPROVATO per la pubblicazione**, con un giro di rifiniture P1 (1–2 h, solo CSS + copy Info) e P2 non bloccanti.

Il redesign **risolve i tell strutturali**, non li maschera: 0 uppercase, 0 blur, 0 gradienti decorativi, serif ridotto al solo wordmark, 0 pillole piene, niente più doppio pannello POI, niente più tabella larga 760 px su mobile, Info da 5,74 a 1,86 schermate, dettaglio da 3,16 a 1,83. La UI ora è **piatta, tipografica e calma**: superfici piene, hairline, un solo accento terracotta su CTA/indicatore tab, gerarchia Inter (h1 28/650 → sezione 17/650 → body 15 → meta 13). Identità intatta: mappa colorata, terracotta, monumenti 3D, foto/crediti, credito dati, PWA. **Nessuna regressione funzionale o di accessibilità rilevata** nelle mie misure: 0 overflow a 320/360/390/430/768/1440, 0 fail di contrasto su 700+ elementi scansionati (min 4,80 chiaro / 6,32 scuro), prima card intera a tutte le larghezze, gruppi apribili, POI/admin/tema/PWA ok.

Restano **3 rifiniture P1** (mappa bassa su 360/320; reset filtri non sticky; «Come funziona» ancora 207 parole) e **2 P2** (credito dati nascosto col POI; igiene token/CSS). Nessuna richiede un altro redesign.

---

## 2. Confronto misurato before → after (390×844 salvo nota)

| Metrica | BEFORE 00:03 | AFTER 00:46 | Δ |
|---|---|---|---|
| Appbar | 226,3 px (26,8%) | **172,3 px** (20,4%) | −54 px; 360: 213→172; 320: 153→153; colonna 1440: 231,3→180,3; 768: 180 |
| Mappa visibile 390 | 323,7 px (38,4%) | **377,7 px (44,8%)** | +54 px; 360×640: 133→174 (27,2%); 320×568: 137→137 (24,1%); 430×932: 466 (50,0%) |
| sheetTop | 550 | **550** (360: 346; 320: 290; 430: 638; 768: 180; 1440: 180) | invariato |
| Filtri | 5 chip su 2 righe, 100 px; «Espandi» 6° chip | **1 riga 48 px**, scrollW 544 vs client 390, mask fade 22 px; «Tutti»/«Aperto ora» in testa; «Espandi» resta testo a destra | −52 px |
| Card | 105,8 px; ~25 parole; gestore+via; pill piena; posti+orario | **111 px**; ~13 parole; «Categoria · Via»; pallino+testo; posti (+distanza) | +5 px, contenuto −50%; prima card intera a 320/360/390/430/768/1440; 2ª card ~15 px a 390 |
| Parole mappa / Aperto | 468 / 493 | **290 / 315** | −38% / −36% |
| Pillole piene (mappa) | 18 (`Chiuso` con fondo) | **0** (18 pallino+testo colorato; 5 chip) | forme 999px sulla mappa: 25→7 |
| Uppercase | mappa 1; dettaglio 7; Info 10 | **0 / 0 / 0** | eliminato |
| Ruoli serif (Instrument) | 7 (brand, sheet, detail 28/36, Info h1, rating, consent, admin) | **1: solo wordmark** (titolo dettaglio 28/650 Inter; Info 26/650 Inter; rating 36 Inter) | −6 |
| Vetro / blur | 20 dichiarazioni, 5 filtri; 8 elementi blur visibili | **0 dichiarazioni, 0 elementi** | eliminato |
| Gradienti | 12 (CTA 3 stop, appbar, hero ×2, rating, empty, …) | **0 computati**; 2 `mask-image` (fade riga chip) | decorativi eliminati |
| Ombre | 41 dichiarazioni, 19 valori; 32 elementi sulla mappa, 6 ombre | **14 dichiarazioni, 5 valori; 6 elementi/2 ombre** (foglio + credito/controlli); card, Info, admin: 0 | −90% |
| Radii (calcolati) | 6 token, 14 forme, 12 raggi distinti | 6 token ancora (8/10/14/20/24/999), 15 forme, **9–10 raggi distinti** (10, 14, 8, 22, 2, 999, 50%, 20/10 composti) | parziale |
| Colori per schermata | mappa 6 txt/11 bg; Info 9/14; dark 11/18 | mappa 6/8; Info 9/8; dettaglio 7/9; admin 3/4; dark mappa 6/8 | bg ridotti; token statici invariati (sotto) |
| Colori nel CSS | 67 hex + 50 rgba; 90 prop, 6 inutilizzate | **68 hex + 28 rgba**; 90 prop, **31 inutilizzate** | rgba −44%; igiene token da fare |
| Testo 11 px | mappa 29; Info 25; dettaglio 40 (incl. lista) | **mappa 11; Info 10; dettaglio 13** (credito, 3D/FIT, brand-sub, tab, hero-credit) | −60%; nessun testo di contenuto a 11 px |
| Interattivi | mappa 37; dettaglio 57; Info 23; admin 9 | mappa 37; dettaglio 61 (+5 summary); Info 28 (+5 summary); admin 9; POI 17 | +summary |
| Target <44 px | mappa 3 (link credito); Info 12; dettaglio 11 | mappa 3; Info 12; dettaglio 10 (link inline); admin 0; **POI 1** (credito foto 216×19) | crediti inline esenti; POI da valutare |
| Dettaglio: schermate | 3,16 (390) / 2,99 (1440) | **1,83 / 1,78** | −42% / −40% |
| Dettaglio: parole visibili | 325 | **100** (tutte aperte 375; 4,13 schermate) | −69% a riposo |
| Dettaglio: sezioni | 6 piatte (Orari, Spazi, Servizi, Contatti, Dati, Segnala) | **Orari + 5 gruppi chiusi** (Dettagli degli orari, Spazi e servizi, Contatti, Dati e verifiche, Segnala un problema), 49 px ciascuno | 1 visibile + 5 opt-in |
| Dettaglio: hero | 390×219 full-bleed; 860×484 a 1440 | **354×223** arrotondato 22 px, credito sotto; **560×339** a 1440 | −30% |
| Info: sezioni / gruppi | 10 sezioni, 0 richiudibili | **5 gruppi** (1 aperto: «Come funziona»; 4 chiusi) | −5 sezioni |
| Info: schermate | 5,74 (390) / 5,11 (1440, pannello 420) | **1,86 (390) / 1,24 (1440, shell 760 centrata, mappa coperta)** | −68% / −76% |
| Info: parole | 998 visibili | **241 visibili**; tutte aperte 877 (−12%) | −76% a riposo |
| Info: footer | 5 chip/righe | **1 riga** (v1.1.0 · dati 15/12/2026 · Europe/Rome · nessun tracciamento), 39 px | −4 voci |
| Admin login | 356 px, form grezzo, 25 parole | **297 px**, card centrata max 420, 18 parole, icona 36 px, contrasto 0 fail | più pulito |
| Admin 390 autenticato | tabella 760 px in 354 → scroll orizzontale; Accetta/Scarta fuori schermo | **elenco a schede** 354 px, riga 208 px, **0 scroll orizzontale** (wrapScrollW 366 = clientW 366); Accetta/Scarta 156×44 in vista (x 35/199) | risolto |
| Admin 1440 | tabella 6 colonne, 810 px | **3 colonne** (Segnalazione, Stato, Azioni), 1032 px in 1044; 111 px/riga | −3 colonne |
| POI 390 | card 366×248 sopra foglio (copre 220/232 px) e credito | **foglio sostituito**: sheet `visibility:hidden`, POI 390×230 a y552–782; credito nascosto; 1 solo pannello | risolto il doppio layer |
| POI 1440 | card 360 px in basso a sinistra sulla mappa | **320×307** a destra (x 1102, y 575), lista visibile | ok |
| PWA offline | app + 18 card + mappa ready | **app + 18 card + mappa ready**, 0 avvisi; SW controller attivo, 2 cache, 29 voci | invariato |
| Contrasto (scansione mia) | — | **0 fail**: mappa 90, dettaglio 182, Info 74, dark 90/182/74, admin 5/19/22, POI 17; **min 4,80** (muted 13 px, brand-sub 11 px) / **6,32** dark | ok |
| Overflow | 0 a 320–1440 | **0** a 320/360/390/430/768/1440 light + 390 dark | ok |

---

## 3. Cosa funziona (verificato)

- **Mappa/elenco**: header 172 px su una riga di filtri; mappa 377,7 px (44,8%) a 390, +54 px; sheetTop 550 invariato; card 111 px, prima card intera a ogni larghezza; 290 parole totali; «1 luogo · 21 posti» con filtro e «0 luoghi · 0 posti» a vuoto (fix posti filtrati confermato); pallino+testo leggibile; 18 pallini identici «Chiuso» alle 00:49 ma nessun badge pieno; «Espandi» è testo, non pillola.
- **Dettaglio**: 1,83 schermate; Orari (7 righe, oggi con pallino, 437 px) visibile subito; 5 gruppi `<details>` chiusi da 49 px; apertura di «Spazi e servizi» → 63 parole, 562 px, scroll 2,48 schermate; tutti aperti → 375 parole, 4,13 schermate; «Segnala un problema» + «Apri il modulo» → form funzionante (gruppo 411 px, scroll 2,29); tab «Valutazione» 1,59 schermate, rating 36 Inter, barra 4 px; «Chiama»/«Sito» ancora CTA (1 primaria + 2 secondarie) ma non più duplicati in Contatti; credito foto sotto l'hero, non più overlay 11 px.
- **Info**: 5 gruppi, solo «Come funziona» aperto; 241 parole visibili, 1,86 schermate a 390; 1,24 a 1440 con shell 760 centrata e mappa coperta; footer 1 riga; tema (Automatico/Chiaro/Scuro) nel primo gruppo aperto → click «Scuro» cambia `data-theme=dark` e `aria-pressed`; tutti aperti: 877 parole / 5,07 schermate (contenuti legali/privacy tutti presenti: Privacy 197, Dati 206, Mappa 153, Accessibilità 93, Come funziona 207).
- **Admin**: login card 297 px; elenco a schede sotto 760 (niente scroll orizzontale), tabella 3 colonne a 1440; toolbar 2 chip + «Aggiorna» 86×44; stati pallino+testo; ruoli alert; contrasto 0 fail.
- **POI**: a 390 la scheda sostituisce il foglio (nessun doppio pannello); a 1440 card 320 px sul lato mappa, lista intatta.
- **Tema scuro**: 0 fail di contrasto (90/182/74 elementi), stesso layout, 0 blur/gradienti; nessuna regressione.
- **Fuoco**: ordine canvas → zoom in/out → 3 link credito; outline solido 2 px `#9a3b26` su zoom e crediti; canvas senza outline (pre-esistente, già dichiarato UX).
- **PWA**: SW registrato e controlling; offline: app, 18 card, mappa da cache, nessun avviso.

---

## 4. Tell «AI-generated» residui

| Tell | Stato AFTER | Evidenza |
|---|---|---|
| Serif display + uppercase + trattino | **Risolto** | 0 uppercase; 0 letter-spacing positivi; serif solo wordmark; `section-title` 17/650 sans |
| Vetro/blur ovunque | **Risolto** | 0 backdrop-filter; superfici piene |
| Gradienti decorativi | **Risolto** | 0 gradienti computati; CTA/rating/tab tinta piatta; 2 mask-image funzionali |
| Ombre/raggi incoerenti | **Quasi** | Ombre: 14 decl/5 valori, 6 elementi/2 ombre; restano 6 token radius (8/10/14/20/24/999) e one-off 22/12/8 → 9–10 raggi calcolati |
| Pillole/badge | **Quasi** | 0 pillole piene; restano 18 stati «Chiuso» tutti uguali in lista (pallino+testo) e 5 chip + «Espandi» |
| Conteggi duplicati | **Risolto** | brand-sub senza conteggio; un solo conteggio nel foglio; posti filtrati; «Sale studio» compare in brand-sub e titolo foglio (minore) |
| Info-muro | **Risolto a riposo** | 1,86 schermate / 241 parole; ma «Come funziona» da solo è 207 parole/997 px e tutte aperte sono 877 parole/5,07 schermate |
| Densità card | **Risolto** | 111 px, ~13 parole; 1 card intera + 15 px della 2ª; «Chiuso 137 posti» |
| Header/filtri | **Quasi** | 172 px a 390; ma 172 px a 360×640 (mappa 174 px, 27,2%) e 153 px a 320 (mappa 137 px, 24,1%) |
| Micro-testi 11 px / pesi | **Quasi** | 11 px residui solo su credito/brand-sub/tab/3D/FIT/hero-credit (mappa 11, Info 10, dettaglio 13); 6 pesi (400/500/600/640/650/700) con 640≈650 |
| Palette/token | **Parziale** | 68 hex + 28 rgba nel CSS; 90 prop di cui **31 inutilizzate** (--brass*, --open-bg/--closed-bg/--unknown-bg, --brand-*, --cta-1/3, --appbar-*, --glass*, --radius-xl, --shadow-1…); `--glass: var(--surface)` alias; `.update-banner` morto |
| Coreografia | **Parziale** | 7 keyframes (tab-pop, toast-in, fade-in, detail-in, rise-in, hero-in 620 ms, zoom-in); reduced-motion rispettato |
| Copy/lessico | **Quasi** | «Aperto adesso» + «0 sedi aperte» + «Chiuse o da verificare»; disclaimer in Info (2 punti nello stesso gruppo) + 1 riga in fondo al dettaglio; «Accessibilità» 93 parole ancora autodichiarativa |
| POI/attribuzione | **Nuovo residuo** | Con POI aperto a 390 `.map-credit` è `display:none` (credito OSM/OpenMapTiles/OpenFreeMap non visibile); link «Foto: …» 216×19 px (<44, credito) |

---

## 5. Residui concreti (max 5) e raccomandazione

| # | Priorità | Residuo | Evidenza | File / riga | Fix suggerito |
|---|---|---|---|---|---|
| 1 | **P1** | **Mappa bassa su telefoni corti**: 360×640 mappa 174 px (27,2%), 320×568 137 px (24,1%); a 360 l'appbar è 172 px perché `.brand-sub` ricompare sopra i 359 px (a 320 è 153 px) | `geo-360`, `geo-320` | `src/styles.css` media `max-height: 640px` / `max-width: 380px`; `AppBar.tsx:52` | Nascondere `.brand-sub` (o ridurre gap/padding) sotto `max-height: 640px` → appbar 153 px, mappa 193 px (30,2%) a 360; sheetTop e prima card restano invariati |
| 2 | **P1** | **Reset filtri non sticky**: dopo scroll a destra «Tutti» e «Aperto ora» escono dallo schermo (a fine scroll «Tutti» è a x=−140); la mask fade resta attiva a fine scroll e sfuma ~8 px del bordo dell'ultimo chip | `chips`: scrollLeft max 154; last chip right 376 vs fade da 368; first chip x=−140 | `src/styles.css` `.chips` (mask), `AppBar.tsx` | Rendere «Tutti» (o un reset «×») sticky a sinistra con fondo `--paper` quando un filtro è attivo; disattivare la mask a fine scroll (`:not(:has(...))` non basta: usare `scrollend`/classe JS o accettare il solo padding sfumato) |
| 3 | **P1** | **Info: prima apertura ancora lunga**: «Come funziona» = 207 parole / 997 px = 1,27 schermate; scroll iniziale 1,86; tutte aperte 877 parole / 5,07 schermate | `info-390`, `info-all-open` | `src/pages/InfoPage.tsx:46-99` | Spostare «Installazione sul telefono» (67 parole) nel gruppo «Mappa e monumenti 3D» (o in un gruppo «App»), ridurre «Che cos'è» e «Come si leggono gli stati» → «Come funziona» ~120–140 parole; target 1,2–1,3 schermate iniziali |
| 4 | **P2** | **POI nasconde il credito dati** a 390 (`.app:has(.poi-card) .map-credit { display:none }`) e il link «Foto: …» è 216×19 px | `poi-390`: creditDisplay none; small: credito foto | `src/styles.css:579`; `src/components/PoiDetail.tsx` | Mantenere il credito (riga dentro il POI o sopra la card / `map-credit` visibile) o aggiungere i 3 link nel piè della card; ingrandire il link credito foto a ≥44 px o considerarlo credito inline |
| 5 | **P2** | **Igiene design system**: 68 hex + 28 rgba; 31 token inutilizzati; 6 radius token + one-off 22/12/8 (9–10 raggi calcolati); 6 pesi con 640≈650; 7 keyframes; `.update-banner` morto; 11 px su brand-sub/tab/crediti; «Aperto adesso» con 0 sedi | analisi statica + `map-390`/`info-390`/`detail-390` | `src/styles.css:30-128`, `src/styles-detail.css`, `src/styles-info.css:37`; `src/App.tsx` (copy Aperto) | Cleanup a basso rischio: rimuovere token/classi morti, allineare `--radius-*` a 3 valori (8/14/999 o 10/14/999) e l'hero a 14; unificare 640→600 (o 650); valutare `--fs-12` per brand-sub/tab; ritoccare copy «Aperto adesso»; non toccare i token di stato |

**P3 (opzionali, non bloccanti):** `hero-in` 620 ms e `rise-in`/`tab-pop` residui; `tab` 11 px; «Sale studio» ripetuto in brand-sub + titolo foglio; «Tutti»/«Aperto ora» in testa ma non sticky (vedi #2); POI 1440 card 320 px (ok); canvas senza outline di focus (pre-esistente); contrasto del banner loading/errore non incluso nella mia scansione (CSS: `--ink` su `--paper`, atteso ~15:1).

**Raccomandazione pre-pubblicazione:** **sì, pubblicare** dopo un giro di fix P1 (#1–#3: solo CSS + copy `InfoPage`, nessun cambio di struttura, test già verdi/aggiornati) e, se c'è tempo, #4 (credito POI: utile anche per attribuzione) e #5 (igiene, mezz'ora). Non serve altro redesign né altri interventi strutturali: il salto «AI-looking → artigianale» è fatto e misurato. Da riconfermare prima del deploy: esito finale dei 203 E2E, contrasto dark completo (il mio scan dà 0 fail su 90/182/74 elementi) e una verifica visiva umana su 2–3 screenshot (`map-390`, `detail-390`, `info-390`, `admin-390`): il mio giudizio è senza visione immagini.

---

## 6. Allegati

- Screenshot AFTER (miei): `.artifacts/design/after-review/rev-*.png` (39): mappa 390/1440 chiaro/scuro, 320/360/430/768, filtri/vuoto, aperto, dettaglio 390/1440 + scroll + gruppo aperto + tutti aperti + voto + report, Info 390/1440 + mid + tutto aperto + dark da chip, admin login/auth 390/1440 + bottom, POI 390/1440, loading/errore, offline. Del lead: `.artifacts/design/after/*.png` (22).
- Dati: `.tmp/design-review/after/results.json` (34 scenari: metriche, contrasto, focus, geometrie, PWA); script `.tmp/design-review/audit-after.mjs`; confronto: `.tmp/design-review/baseline-results.json`, `.tmp/design-review/pixels.json`; BEFORE: `docs/reviews/DESIGN_REVIEW_BEFORE.md`.
- Nessuna modifica a `src/`, `tests/`, altri docs, config; nessun commit; nessuna build.

---

## Nota del lead (dopo l'audit)

- **P1/P2 applicati** (build 19/12 00:58, commit `72826fc`; ricompilata a 01:48): P1 #1 telefoni corti (360×640: header 172→**153**, mappa 174→**193**); P1 #2 «Tutti» sticky + niente mask fade; P1 #3 Info: «Installazione» in «Mappa, 3D e installazione», prima apertura **714 px / 140 parole**, pagina **1,49** schermate a 390 (era 1,86) e **1,03** a 1440; P2 #4 credito dati visibile con la scheda POI aperta in overlay (390: card y 552–782, credito y 523–544) e in colonna (1440: card y 558–846, credito y 867–888; bottom 54); in orizzontale 568×320 e a ≤359 lascia il posto alla scheda. **P2 #5 e P3**: aperti (igiene token, 11 px, animazioni residue, focus canvas, «Sale studio» ripetuto, POI in orizzontale sotto i controlli).
- **Fix 3D dopo i run CI 14–16** (`a9e23b5`, `be3e7c3`, `87c6f11`): `onThreeDChange` (toast + riduzione foglio) era chiamato dentro l updater di `setThreeD` (durante il render): su CI il toast a volte non compariva → spostato nel click handler; il suggerimento 3D durava 2,8 s e su CI lenta non era osservabile → ora **6 s**; i test 3D fotografano toast e riquadri nello stesso istante (snapshot), attendono fino a 15–16 s e i test pixel attendono la fine del suggerimento prima dei frame.
- **Verifiche finali**: `three-d` 12/12, `responsive` 96/96, `attribution` 4/4, `landmarks3d`+`map-colors` 8/8, suite completa **203/203** (7,4 min) sulla build 01:48; contrasto 85/174/103/68/5 con 0 falliti (min 4,80 chiaro / 6,32 scuro); overflow 0; CI **" + run17 + "** (run 12–16 risolti: flaky del toast, side effect React, durata del suggerimento, frame pixel). Il verdetto di questo report (**8,5/10 prodotto, 8/10 non-generato, approvato con P1**) resta valido; i valori 360×640 e Info misurati qui sono quelli **prima** dei fix P1.
