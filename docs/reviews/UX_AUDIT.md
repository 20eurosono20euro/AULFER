# UX/UI Audit — Ferrara Study Map, build 22:11 (revisione 12)

**Auditor:** ux-auditor (product design / UX heuristics) · **Data:** 18 dicembre 2026, 23:11–23:35 Europe/Rome  
**Oggetto:** build `dist/` 22:11 servita da `http://127.0.0.1:8787` (sola lettura; nessuna modifica a sorgenti, dati, build, test).  
**Metodo:** Playwright standalone (chromium headless) per screenshot, misure DOM/geometria, contrasto calcolato, ordine di tabulazione, `ariaSnapshot`; lettura di `src/` e `data/` per correlare i comportamenti.  
**Artefatti:** 44 screenshot in `.artifacts/ux-audit/shots/` (non versionati), misure in `.artifacts/ux-audit/{layout,contrast,focus}.json`; script in `.tmp/ux-audit/`.  
**File di repo toccati:** solo `docs/reviews/UX_AUDIT.md` (nuovo). Nessun commit/push, nessuna modifica a `src/`, `tests/`, `functions/`, `public/`, `data/`, `vite.config.ts`, `wrangler.toml`, `package.json`; nessun `npm run build`.

> **Limite dichiarato (importante).** Il modello di questa sessione non accetta immagini: **non ho potuto guardare gli screenshot**. Le valutazioni visive/estetiche qui sotto derivano da geometria misurata, CSS calcolato, contrasto e pixel sampling, non da un giudizio d'occhio; gli screenshot restano a disposizione del lead per la verifica visiva. Il server 8787 è caduto intorno alle 23:27 durante una prima misura dei monumenti 3D; il lead lo ha riavviato e la misura è stata ripetuta con successo alle 23:32 (la caduta non è attribuibile al prodotto) — risultati in P2-4.

---

## 1. Sintesi e verdetto

**Verdetto: APPROVATO CON RISERVE — 8,2/10** (lente product design; la revisione indipendente §16 dava 9,5 su qualità tecnica/compliance, che non contesto). Nessun **P0** (nessun blocco, nessuna perdita dati, nessuna regressione funzionale grave). **Tre P1** da chiudere prima del go-live: due sono quick win di poche righe (filtri inerti nella tab «Aperto», ricerca che non trova «aula»/«universita»), uno è una riga di contenuto interno che trapela nell'interfaccia («indicato nel prompt»).

| Area | Voto | Nota sintetica |
|---|---|---|
| Primo impatto e gerarchia (390 / 1440, chiaro / scuro) | **8,0** | Sistema visivo coerente e riconoscibile; a 390 il marchio + ricerca + 2 righe di chip occupano 226 px (27%); la mappa resta protagonista a 390/430/1440, **non** a 360–375×667 (vedi P2-1). |
| Riga `.map-credit` e cerchio «i» | **8,0** | Cerchio «i» sparito, 3 link presenti e leggibili (contrasto ≥ 4,5:1 garantito dal vetro al 95%). 390: 1 riga, 350 px; 320–375 e 768: 2 righe, 36 px; a 320 il credito arriva a 4 px dallo zoom. Il problema vero sono le **aree di tocco dei link: 14,8 px** (P2-2). |
| Scoperta 3D e monumenti | **6,0** | Pulsante 3D comprensibile ma ambiguo (icona «strati» + «3D», nessuna uscita «2D»); solo 2 monumenti su 5 hanno un'etichetta (Castello e Duomo sono POI); a zoom 15,2 gli altri 3 sono indistinguibili da edifici generici (stima geometrica: impronta 20–50 px, estrusione 6–12 px). Nessun hint/legenda/auto-zoom. Misura a pixel riuscita (8787 riavviato): 3.024 px cambiati a 15,2 = 0,9% della viewport; 4 monumenti fusi in un unico blocco, Diamanti isolato 40×32. |
| Touch ergonomics (320/360/390/430) | **8,0** | Tutti i controlli sono ≥ 44 px tranne i 3 link del credito (14,8 px di altezza); nessun overflow orizzontale; prima scheda intera in peek in tutti i 7 viewport; 11 px usato per 29 elementi, contrasto alto, ma il credito a 11 px è al limite. |
| Flussi (ricerca, Aperto ora, scheda, voto, segnalazione, Info, Admin) | **7,0** | Tab «Aperto» dopo le 22:00: empty state corretto nel testo ma taglia fuori le 18 sedi chiuse (sotto la piega) e i chip sono inerti (P1-1). Ricerca con accenti/«aula»/POI non trovati (P1-2). Scheda e Info solidi. Voto, segnalazione, Admin, PWA: solo code review + screenshot, non eseguiti end-to-end in questa passata. |
| Microcopy, aria, alt | **7,5** | Tono caldo e onesto, buoni plurali e date; refusi residui da revisione precedente («pulsante dell'attribuzione», «nel prompt», «FIT», «Zoom in/out», «Map», doppio vocabolario degli stati). |
| Confronto con Apple/Google Maps e PWA moderne | **7,5** | Identità e mappa sono già «nuove»; mancano scoperta del 3D, ricerca tollerante, gerarchia dei titoli in Info, installazione guidata. |

**Consiglio al lead:** pubblicare tecnicamente si può, ma prima del go-live chiuderei i tre P1 (sono tutti a basso rischio: 2 fix CSS/JS + 1 riga di dato) e il P2-2 (tap area credito, CSS). Il resto è un ciclo successivo.

---

## 2. Punti di forza (con evidenza)

- **Contrasto reale eccellente.** Scansione DOM su 15 stati/temi: **1.609 nodi di testo, 0 fallimenti**; minimo **4,80:1** in chiaro (brand-sub/muted su carta) e **6,32:1** in scuro (`.artifacts/ux-audit/contrast.json`). Nessun testo fuori soglia in home, Aperto, dettaglio info/rating/report, Info, admin login.
- **Bersagli tattili:** su 390 e 320 **tutti** i `button`/`a`/`input`/tab sono ≥ 44 px tranne i 3 link del credito (14,8 px): chip 44, tab 49 (46 in colonna), ricerca 46, clear 44, controlli mappa 44×44, 3D 64×44, zoom 44×44, grip 44, toggle 44, card ~106×366. Zero overflow orizzontale in 10 configurazioni.
- **Prima scheda sempre intera** nel foglio a peek (320, 360, 375, 390, 430): `fits: true` in tutte; il foglio parte da peek (mappa protagonista) e non da half.
- **Credito dati:** nessun controllo attribuzione MapLibre né cerchio «i» nel DOM (`attributionControl: false`, `MapCanvas.tsx:105`; `.maplibregl-ctrl-attrib*` = 0, `.maplibregl-ctrl-bottom-left` vuoto); 3 link con URL/testo corretti, `role=note`, `aria-label` «Fonti dei dati cartografici»; 390: 1 riga 350×21 a 10–360 × 523–544; 320: 2 righe 250×36 a 10–260 × 248–284; 768: 338×36; 1440: 350×21; nessuna sovrapposizione con foglio, controlli, zoom, header, tabbar.
- **Focus ring presente e visibile** su tutti i controlli testati (computato `solid 2px rgb(154,59,38)`, offset 2 px) compresi i 3 link del credito (screenshot `50-focus-credit-390.png`); card con outline offset 1 px.
- **Tema scuro reale e completo** (token ridisegnati, mappa notturna, 3D con cielo/luci dedicate); nessun lampo chiaro (già verificato in §11).
- **Onestà del dato:** «Non indicato» invece di dedurre, fonti con data di consultazione, «Dati e verifiche», nota di indipendenza, privacy chiara, nessun dark pattern.
- **Design system:** scala tipografica chiusa a 8 dimensioni, token, radius coerenti, vetro; la ricerca ha `font-size: 16px` (nessuno zoom iOS), i campi idem. `prefers-reduced-motion` e `prefers-reduced-transparency` rispettati.
- **Stati e a11y di base:** `aria-pressed` su chip/3D, `aria-current` su tab, `aria-live` «N sedi aperte su M», `role=alert` in errore, dialog con focus trap nel lightbox, `ariaSnapshot` del credito e della ricerca corretti (searchbox con nome italiano).

---

## 3. Problemi per gravità

### P0 — nessuno

### P1 — da chiudere prima del go-live

**P1-1 · I chip dei filtri sono inerti nella tab «Aperto» e poi «esplodono» tornando su «Mappa».**
- Evidenza (Playwright, 390×844, 8794, 23:28): partendo da `/#/aperto` pulita → «Aperto adesso · 0 sedi aperte · 23:26», 18 card, sezione «Chiuse o da verificare». Tap chip **Biblioteca** → `aria-pressed: true`, ma **restano 18 card** e le prime 4 hanno meta «Università d…» (biblioteche + dipartimenti insieme). Tap tab **Mappa**: chip «Aperto ora» + «Biblioteca» entrambi `true`, **0 card**, «Nessun risultato» (perché `onlyOpen` è attivo e alle 23:28 è tutto chiuso).
- Causa: `App.tsx:147` `const skipFilter = tab === 'aperto'`; `App.tsx:155-158` salta categorie e `onlyOpen`, ma `AppBar` continua a mostrare e aggiornare gli stessi `filters` (`AppBar.tsx:75-114`).
- Impatto: l'utente tocca un filtro, lo vede attivo, la lista non cambia; cambiando tab si ritrova filtri invisibili attivi e una lista vuota inspiegabile. È il difetto UX più irritante emerso.
- Fix suggerito (S, quick win): sulla tab «Aperto» non mostrare i chip di categoria né «Aperto ora» (o mostrarli disabilitati e scollegati dallo stato); in alternativa applicare i filtri anche lì e togliere `skipFilter`. Aggiornare i test che contano i chip. Rischio basso.

**P1-2 · La ricerca non trova ciò che il placeholder promette.**
- Evidenza (Playwright, stato pulito, 390×844, 23:31): `aula` → **0** («Nessun risultato»); `sala` → **0**; `castello` → **0**; `universita` → **0**; `università` → **18**; `dipartimento` → 5; `via` → 15; `biblioteca` → 7. Conferma offline sul haystack esatto di `App.tsx:150-161`: `aula` 0, `sala` 0, `universita` 0, `università` 18.
- Causa: il haystack è `name + shortName + street + operator` in lowercase, **senza normalizzazione degli accenti**, senza categoria/alias («aula» non compare in nessun nome; il placeholder dice «Cerca aula, biblioteca, via…», `AppBar.tsx:64`), senza POI (`castello` è un POI sulla mappa ma non è cercabile), senza stanze. L'empty state dice «Prova a cambiare i filtri o a cercare per indirizzo»: fuorviante se il problema è la parola cercata.
- Fix suggerito (S–M): normalizzare (`normalize('NFD')` + strip dei diacritici) su query e haystack; aggiungere categoria (`CATEGORY_LABELS`), nomi stanze, alias «aula/sala studio» e i POI (o almeno i monumenti); in alternativa, quick win di copy: placeholder «Cerca per nome, ente o via…» + empty text «Nessun risultato per “xyz”. Prova con il nome della sede o dell'ente.». Rischio basso.

**P1-3 · Copy interno visibile all'utente: «Supermercato indicato nel prompt…».**
- Evidenza: `data/venues.json` (POI `lidl-oroboni`), `note`: «Supermercato indicato nel prompt come punto di riferimento nella zona della stazione.»; `PoiDetail.tsx:14` rende `poi.note` nella card che si apre toccando il POI. «Nel prompt» è linguaggio di commessa, non da prodotto. Inoltre un supermercato come POI di una mappa di sale studio è un residuo da valutare (i POI utili sono Duomo, Castello, Stazione).
- Evidenza indiretta: tap sul POI non eseguito in questa passata; la catena dato→render è certa per codice (`grep -n 'nel prompt' data/venues.json`).
- Fix suggerito (XS, quick win, dato): riscrivere la nota («Supermercato vicino alla stazione, utile per una pausa») o rimuovere il POI; controllare che nessun'altra nota contenga «prompt»/«brief». Rischio nullo.
### P2 — prossimo ciclo (impatto percepibile)

**P2-1 · Su iPhone SE / telefoni bassi la mappa non è protagonista: 147 px di striscia, il 40% coperto da controlli.**
- Misure (390×844): header 226,3 · striscia mappa 323,7 · sheet 232 · tabbar 62; overlay (controlli+zoom+credito) coprono 14,3%. **375×667: header 226,3 (34% dello schermo), striscia 146,7, overlay 39,6%** (controlli 236–280, zoom 236–324, credito 331–367, foglio 373). **360×740: striscia 219,7, overlay 27,1%.** **320×568: header 153, striscia 137,2, overlay 45,1%**; qui credito 10–260 × 248–284 e zoom 264–308 × 163–251 → **4 px di gap orizzontale** e 2,5 px di sovrapposizione verticale (non si toccano, ma sono appiccicati). 430×932: striscia 411,7, overlay 10,2%. 768: pannello 319 + mappa 448 (overlay 5,3%); 1440: pannello 419 + mappa 1020 (overlay 2,2%).
- Causa: header a 226 px perché a 360–430 i 5 chip vanno su **2 righe** (riga 2: «Dipartimento»+«Sede esterna» a 360/390; solo «Sede esterna» a 430) mentre a ≤359 diventano una riga scrollabile (`styles.css:413-434`, `962-978`). La riga in più costa 50 px di mappa.
- Proposta (quick win CSS, S): chip su **una sola riga scorrevole** con mask/fade e scroll-snap in tutti i portrait (o almeno ≤430). Header ≈ 176: striscia 375×667 147→197 (**+34%**), 390×844 324→374 (+15%), 360×740 220→270. Rischi: filtri nascosti → mitigare con fade più marcato e `scroll-snap`; i test responsive che fissano header/sheetTop (360→346, 390→550, 430→638…) vanno aggiornati. Alternativa: nascondere `brand-sub` anche a 360–430 (risparmia 16 px).

**P2-2 · I link del credito hanno area di tocco 14,8 px: il vecchio cerchio «i» era 44×44, ora si tocca una riga di testo.**
- Misure: link 164×14,8 · 75×14,8 · 73×14,8; gap tra link 11 px (390); a 320 «OpenMapTiles»/«OpenFreeMap» stanno sulla 2ª riga con 10 px di gap orizzontale (x 18–93 / 104–177). A 390 il link 3 finisce a x 352, il credito a 360. WCAG 2.5.8 (24×24) è probabilmente salvo per l'eccezione «inline», ma su touch il rischio di aprire il link sbagliato o di non aprire nulla è concreto (dito ≈ 45 px).
- Fix (quick win CSS, S): aumentare l'area attiva senza cambiare l'aspetto, es. `.map-credit a { padding: 9px 5px; margin: -9px -5px; }` (target ~33 px) oppure layout a 2 righe con link `min-height: 32–44px`; separatori con `margin: 0 8px`; a 320 coordinare con P2-1 (più striscia) per non finire addosso allo zoom. Rischio: il credito cresce in altezza → rivedere `bottom` e il caso 320 (già stretto).

**P2-3 · Empty state di «Aperto adesso» dopo le 22:00: messaggio giusto, ma le 18 sedi chiuse sono sotto la piega e l'icona è una lente.**
- Misure 390×844 (23:26): body del foglio y 648,6–782 (clientH 133, scrollH 2291); blocco `.empty` 648,6–835,6 (**187 px, tagliato dal foglio**); titolo «Chiuse o da verificare» a y 851,6 → **69,6 px sotto il bordo visibile**, con 18 card «Chiuso» sotto. L'utente vede solo «Nessuna sede aperta adesso · Gli orari pubblicati non prevedono aperture… Controlla la scheda di ogni sede o riprova più tardi» e non sa che scorrendo ci sono tutte le sedi chiuse. L'icona è `SearchIcon` (magnifier): semantica sbagliata per un problema di orario.
- Fix (quick win, S): empty compatto (icona `ClockIcon`, padding 14–16 px, testo in 1–2 righe) + riga «18 sedi chiuse oggi · scorri per vederle» o un bottone «Mostra le 18 sedi chiuse» che porta/espande; in alternativa, sulla tab «Aperto» mostrare direttamente la sezione «Chiuse o da verificare» con un banner compatto «0 aperte adesso» e spostare l'empty sotto (o non mostrarlo se `closedNow.length > 0`). Aggiornare il test che si aspetta l'empty. Rischio basso.

**P2-4 · Scoperta del 3D e dei monumenti: 3 dei 5 monumenti non hanno etichetta e a zoom 15,2 sembrano edifici qualsiasi.**
- Cosa è verificato: pulsante 64×44 con `LayersIcon` + «3D» 11 px, `aria-label` «Vista 3D degli edifici», `aria-pressed`; attivo = gradiente terracotta; tooltip solo hover (`title`); visibile solo se `snap !== 'full'` (`styles.css:298`, controlli nascosti a foglio pieno); attivandolo da half il foglio torna a peek; toast «Vista 3D attiva: ruota con due dita o Ctrl + trascina» per 2,8 s, identico su touch/desktop e **non nomina né edifici né monumenti** (`App.tsx:275-281`); nessun caricamento/errore visibile se i GLB falliscono (solo `window.__fsmLandmarks`).
- Cosa è stimato (geometria, non pixel): a zoom 15,2 a Ferrara ≈ **2,95 m/px**; dal manifest `public/models/landmarks/manifest.json`: Castello 120,7×144,5 m, h 35,2 → **41×49 px**, estrusione ~12 px; Cattedrale 130×90 m, h 21 → **44×31 px**, ~7 px; Diamanti 63,4×63,6 m, h 23 → **21×22 px**, ~8 px; Ragione 71×55 m, h 27 → **24×19 px**, ~9 px; Municipale h 18. A pitch 55° le altezze restano nell'ordine di 6–12 px: sono **impronte di 20–50 px con estrusione bassa**.
- Etichette: `queryRenderedFeatures` a 15,2 restituisce «Castello Estense» e «Duomo di Ferrara» (sono POI con label), ma **Diamanti, Ragione e Municipale non hanno alcuna etichetta** (nessun layer/label dedicato in `landmarks3d.ts`). Senza label, a 15,2, i 3 palazzi sono indistinguibili da un edificio 3D generico; il Castello e il Duomo si riconoscono più per il POI che per il modello.
- Misura a pixel (390×844, z 15,2, pitch 55°, bearing −18°, 8787 riavviato, 23:32; diff tra 3D con monumenti visibili e `__fsmLandmarks.setVisible(false)`): layer pronto in **540 ms** (localhost, 5/5 modelli), **3.024 px cambiati** = 0,9% della viewport e 2,4% della striscia mappa visibile. I 4 monumenti del centro (Castello, Duomo, Ragione, Municipale) si fondono in un unico ammasso di cluster adiacenti (96×160 + 64×112 + 40×64 + 24×24 + 32×24, ~2.500 px); **Diamanti è l'unico isolato: 40×32 px, 455 px** a (296,232). Proiezioni: Castello (160,391), Duomo (159,485), Ragione (99,495), Municipale (102,433), Diamanti (320,255): tutti nella striscia visibile, ma Duomo/Ragione a 28–38 px dal credito. Conclusione: **a 15,2 i monumenti sono ~3.000 px in tutto, concentrati in un blocco unico; 3 su 5 senza etichetta → si leggono come edifici qualsiasi**. Screenshot `24–31`, diff `d3-a.png`/`d3-b.png` in `.artifacts/ux-audit/`.
- Alternative concrete (impatto/effort/rischi):
  1. **Etichette per i 3 monumenti mancanti** (label map/HTML): impatto alto, effort M, rischio basso; riusare lo stile `pois-labels` o un layer `landmarks-labels` con i 3 nomi; attenzione ai test pixel di `landmarks3d.spec.ts`.
  2. **Legenda/hint in 3D**: pill sopra il foglio o dentro il toast: «3D · 5 monumenti: Castello, Duomo, Diamanti, Ragione, Municipale» con rimando a Info; impatto medio-alto, effort S (copy + CSS), rischio basso.
  3. **Auto-inquadra al primo 3D** se `zoom < 14.6`: `easeTo` su Castello a zoom ~15,2 e pitch 55 (rispettando reduced-motion); impatto alto (porta l'utente dove i modelli si vedono), effort S–M, rischi: sposta la camera senza richiesta, possibili test che assumono centro/zoom, utenti che hanno già inquadrato altro → applicare solo al primo toggle e solo se zoom basso.
  4. **Pulsante più esplicito**: icona cubo/edificio invece di «strati», label «3D» invariata, ma stato attivo con «2D» o icona pianta per uscire; `title`/toast adattati a touch (`due dita`) vs mouse (`Ctrl + trascina`); impatto medio, effort S, rischio basso.
  5. **POI dei monumenti → «Vedi in 3D»** nella card POI (attiva 3D + zoom): impatto medio, effort S–M, rischio basso.
  6. **Zoom automatico/legenda sempre attivi**: sconsigliato (vedi «non fare»): l'auto-zoom a ogni attivazione è invadente.

**P2-5 · Tastiera: il primo Tab finisce sulla mappa con focus invisibile; poi 3 link di credito prima della ricerca.**
- Evidenza (390×844, sequenza Tab misurata): 1° `canvas.maplibregl-canvas` `role=region` `aria-label=Map`, **`outline: none`** (`.maplibregl-canvas:focus-visible { outline: none }`, `styles.css:235-236`) → nessun indicatore di focus; 2°–3° Zoom in / Zoom out; 4°–6° i tre link del credito; 7°–9° posizione/3D/FIT; **10° la ricerca**; poi chip, grip, toggle, card. Con canvas focalizzato: `ArrowRight` sposta il centro (lng 11,6225→11,6265) e `Shift+ArrowRight` ruota (bearing 0→15): la mappa è **operabile da tastiera ma senza focus visibile** (WCAG 2.4.7), e Info promette «Maiusc + frecce da tastiera» (`InfoPage.tsx:89`).
- Inoltre i controlli nativi MapLibre sono annunciati in inglese: «Zoom in», «Zoom out», canvas «Map»; `#map` ha `role=application` e `aria-label` italiano, il canvas interno no.
- Fix (S): focus ring visibile sul canvas (es. `:focus-visible` su `.maplibregl-canvas` o su `.map-pane` con outline brick 2,5 px + offset interno; verificare che non venga coperto da header/foglio); localizzare `locale` di MapLibre o sovrascrivere `aria-label`/`title` dei due bottoni zoom; valutare un link «Vai alla ricerca» o spostare il credito dopo il contenuto. Rischio basso; test a11y da aggiornare.

**P2-6 · La pagina Info dichiara cose non più vere (accessibilità, attribuzione, maiuscolo).**
- `InfoPage.tsx:148-152` (card «Accessibilità»): «…compresi lo zoom della mappa, **il pulsante dell'attribuzione** e la cancellazione della ricerca» → il pulsante non esiste più; «bersagli tattili di almeno 44 px per **tutti** i controlli» → i link del credito sono 14,8 px; «nessun testo obbligatorio in maiuscolo» → `text-transform: uppercase` è applicato a `.section-title` (11 px, presenti in Info e dettaglio), `.brand-sub` (11 px, computed `uppercase`), `th` della tabella admin. Inoltre `InfoPage.tsx:74` cita solo OpenStreetMap tra le fonti cartografiche, mentre il credito della mappa ha tre link (OpenStreetMap, OpenMapTiles, OpenFreeMap); l'ordine del credito cambia tra mappa pronta (OSM · OpenMapTiles · OpenFreeMap) e avviso di caricamento/errore (OpenFreeMap · OpenMapTiles · OSM, con prefisso «Dati:» e © diversi).
- Impatto: fiducia e conformità dichiarata. Fix (XS–S, copy): togliere «pulsante dell'attribuzione», dire «tutti i controlli principali» e aggiungere che i link di credito hanno area attiva estesa (dopo P2-2), riformulare il maiuscolo («nessun testo informativo in maiuscolo; solo etichette di sezione»), aggiungere OpenMapTiles/OpenFreeMap in «Da dove vengono i dati», uniformare ordine/testo del credito. Rischio nullo.
### P3 — backlog / rifiniture

- **P3-1 · «FIT» e «3D» a 11 px sono micro-label tecniche.** «FIT» è inglese/gergo; l'`aria-label` è buona («Inquadra tutte le sedi») ma chi guarda vede «FIT». Proposta: icona «inquadra» o testo «Tutte»; lasciare «FIT» solo se si vuole il look da tool. Il 3D con icona a strati non dice «edifici»: valutare icona cubo. Evidenza: `MapCanvas.tsx:488-508`, computed 11 px/700.
- **P3-2 · Doppio vocabolario degli stati.** Card/Info (StatusPill short): «Chiude presto», «Da verificare», «Orario scaduto»; dettaglio/`hours.ts`: «Chiude a breve», «Orario non indicato», «Orari da verificare». Oggi (23:26) sono tutte «Chiuso», quindi non visibile; lo diventa dopo il 31/12/2026 o nei festivi. `StatusPill.tsx:3-9` vs `hours.ts:146,159,174,210`; legenda Info `InfoPage.tsx:6-12` usa le short. Proposta: un solo lessico (es. «Orario non indicato» ovunque, «Chiude a breve» ovunque) e test. Evidenza da codice, non da runtime (fake clock non eseguito).
- **P3-3 · Voto: slider 0–10 nascosto dietro la tab «Valutazione», default 5.** `RatingPanel.tsx:10` `useState(5)`; l'utente può premere «Invia il voto» senza toccare nulla → voto 5 di default; nessun valore medio in testa alla scheda (solo nella tab). Proposta: mostrare media/numero voti vicino a stato/titolo (o sulla card), etichette agli estremi dello slider (0 «per niente» – 10 «al massimo»), evitare il default o evidenziare il valore da scegliere; non serve riscrivere il sistema. Evidenza da codice; flusso non eseguito.
- **P3-4 · PWA: installazione poco scoperta.** Manifest completo (name, short_name, `start_url: /?fonte=pwa`, standalone, icone 192/512/maskable, 2 shortcut, `display_override`), ma: nessun `screenshots` (il prompt ricco di Chrome non li mostra), nessuna CTA in-app né gestione di `beforeinstallprompt`; le istruzioni sono solo nella card Info «Installazione sul telefono»; su iOS manca un banner/rimando. Proposta: card/banner sottile «Installa l'app» con `beforeinstallprompt` su Android/desktop e istruzioni iOS, + 2 screenshot nel manifest. Non verificati: prompt reale, offline reload, aggiornamento SW in questa passata.
- **P3-5 · Info: gerarchia dei titoli di card.** Le card usano `<h2 class="section-title">` a **11 px uppercase** mentre il corpo è 15 px: il titolo è più piccolo del testo che introduce (funziona come stile editoriale, ma riduce la scannerizzazione di 10 card). Proposta: 15–17 px serif/Inter 650 per i titoli di card, tenendo l'uppercase per le etichette brevi; oppure indice/ancore in cima. Evidenza: `InfoPage.tsx:36,49,61,84,100,118,134,146,156,164`; `.section-title` `styles.css:613-618`; computed 11 px.
- **P3-6 · 11 px: accettabile ma al limite per il credito.** 29 elementi a 11 px in home (5 credito/separatori, 18 pillole, 3 tab, brand-sub, FIT, 3D a 11 px 700); contrasto alto (≥ 4,8). Pillole e tab reggono; il credito è una riga densa di 350 px con tre link sottolineati. Proposta: 12 px per il credito (a 390 passerebbe a 2 righe: 36 px — valutare con P2-1/P2-2) o mantenere 11 px ma con più respiro verticale e link più distanziati. Evidenza: `layout.json` `fsCount`, `credit`. Non è un difetto WCAG.
- **P3-7 · Toast 3D / credito.** In overlay `.app:has(.toast) .map-credit { display: none }` (`styles.css:347`): l'attribuzione sparisce per 2,8 s proprio quando si attiva il 3D; in colonna resta. È un trade-off accettabile (niente overlap), ma la guida OSM chiede attribuzione visibile: meglio alzare il toast sopra il credito (come in colonna) o spostarlo, invece di nasconderlo; il toast poi non dipende da `:has()`.
- **P3-8 · Note e fonti.** «Consultata il …» (Fonte) vs «consultata il …» (Dati e verifiche) — uniformare; «posti» vs «postazioni» (subtitle «1.635 posti», Info «1.635 postazioni censite», sezione «Spazi e postazioni», pill «68 posti»); «Apri nelle mappe» apre Google/Apple Maps (dipende da UA, `geo.ts:38-43`): potrebbe dire «Apri in Google Maps»/«Apple Maps»; `README.md:171` dice ancora «compatta a icona «i»» e `InfoPage` «pulsante dell'attribuzione»: allineare i doc.
- **P3-9 · CSS morto residuo** per il controllo attribuzione rimosso (`styles.css:363-365`, `:root[data-theme=dark] #map .maplibregl-ctrl-attrib…`): nessun elemento matcha (già segnalato in §16 D2). Rimuovere.
- **P3-10 · Admin mobile:** tabella `min-width: 760px` dentro `.table-wrap` con scroll orizzontale: su 390 si legge una colonna alla volta; accettabile per una pagina riservata, ma valutare card impilate sotto 640 px. Solo code review; login/admin non eseguiti.

---

## 4. Verifiche per area (dettaglio misure)

### 4.1 Primo impatto e gerarchia

| Viewport | Header | Chip | Striscia mappa | Overlay su mappa | Sheet | 1ª card |
|---|---|---|---|---|---|---|
| 320×568 | 153 | 1 riga scroll | 137,2 | 45,1% | 215,8 | intera |
| 360×740 | 226,3 | 2 righe | 219,7 | 27,1% | 232 | intera |
| 375×667 | 226,3 | 2 righe | 146,7 | 39,6% | 232 | intera |
| 390×844 | 226,3 | 2 righe | 323,7 | 14,3% | 232 | intera |
| 430×932 | 226,3 | 2 righe | 411,7 | 10,2% | 232 | intera |
| 768×1024 | 231,3 (pannello 319) | 2 righe | 1024 (mappa 448) | 5,3% | 729,7 | intera |
| 1440×900 | 231,3 (pannello 419) | 2 righe | 900 (mappa 1020) | 2,2% | 605,7 | intera |

- 390: brand 38,3 + ricerca 46 + chip 2 righe (94+15) = header 226,3; la mappa (324) è la regione più grande davanti a header (226), sheet (232), tabbar (62). Gerarchia: brand serif 22 px + sottotitolo 11 px caps; ricerca 46 px piena; 5 chip 44 px; mappa; foglio in vetro; tabbar 3 voci. Coerente e riconoscibile.
- 1440: pannello 419 (37vw clamp) + mappa 1020; controlli mappa in colonna in basso a sinistra (y 730–878, x 440), zoom in alto a destra, credito in basso a destra (1076–1426 × 867–888): composizione da «mappa protagonista» con pannello editoriale; buono.
- 768: pannello 319 → card larga 291 e alta 158 (vs 114 a 1440): il testo va a capo nel piè; non rompe, ma il pannello a 320 è stretto per due righe di chip. Valutare `clamp(320px, 38vw, 420px)` o card più compatte; non prioritario.
- 320: brand-sub nascosto; il titolo «Ferrara Study Map» resta; 3 chip visibili (Tutti, Aperto ora, Biblioteca) + sliver di «Dipartimento»; fade a destra. Ok, ma la mappa è una striscia di 137 px con il 45% coperto: è il device in cui il claim «mappa protagonista» regge meno.

### 4.2 Riga `.map-credit` e cerchio «i»

- Cerchio «i»: assente in tutte le 10 configurazioni testate (ready): `.maplibregl-ctrl-attrib` = 0, `.maplibregl-ctrl-attrib-button` = 0, bottom-left vuoto; `attributionControl: false` in `MapCanvas.tsx:105`. Non riverificato nel DOM in loading/errore (screenshot 37–42 catturati, non ispezionati); il codice usa la stessa mappa senza controllo attribuzione.
- 390: 1 riga 350×20,8 a (10, 523,2)→(360, 544), 6 px sopra il foglio; occupa l'86% della larghezza della striscia (350/390). È un «footer» discreto grazie al vetro e al testo soft, ma è più presente del vecchio cerchio: è la scelta voluta (attribuzione sempre visibile) e funziona; a 390 non invade controlli (controlli y 236–280, zoom 236–324, credito 523–544).
- 320: 2 righe (© OpenStreetMap contributors / OpenMapTiles · OpenFreeMap) 250×35,7, y 248,5–284,2; zoom 264–308 × 163–251 → **gap 4 px**, sovrapposizione verticale 2,5 px. Va bene ma è al limite; con P2-2 (target più alti) serve più spazio o un layout diverso a ≤359.
- 360/375: 2 righe 286×35,7 / 301×35,7; il link «OpenMapTiles» chiude la riga 1 e «OpenFreeMap» va a capo: leggibile, la spaziatura tra i due link è 10–11 px.
- 768: 2 righe 338×35,7 in basso a destra (416–754 × 976–1012), 12 px dal bordo; 1440: 1 riga 350×20,8 (1076–1426 × 867–888), 12 px dal basso e 14 px da destra; in colonna il toast 3D (bottom 66) non la copre.
- Focus ring: outline brick 2 px, offset 2 px, ben visibile sul vetro; il link focalizzato mantiene l'underline. Screenshot `50-focus-credit-390.png`. Contrasto: 9,3:1 chiaro / 10,2:1 scuro dichiarati e coerenti con il calcolo sul vetro; il backdrop reale al 95% non altera (pixel sampling del credito non eseguito: rimandato per tempo).
- Rischio di «invasione»: no sui viewport alti; a 320/375 la striscia è già satura (vedi P2-1). Consiglio: tenere la riga, aumentare i target, e guadagnare spazio con i chip su una riga.

### 4.3 Scoperta 3D e monumenti
Vedi P2-4. Aggiungo:
- Il pulsante è l'unico controllo «a larghezza doppia» (64 px) e ha l'etichetta «3D»: è notato. Ma l'icona a strati suggerisce «livelli/stile mappa», non «edifici 3D»; l'etichetta «3D» da sola non dice che ci sono monumenti modellati. A foglio pieno i controlli spariscono (`data-snap=full`): per attivare il 3D bisogna prima ridurre il foglio; va bene (la mappa è coperta), ma un utente che ha aperto «Espandi» non sa che il 3D esiste.
- Al primo toggle non c'è auto-zoom: si resta a 14,1 (dove i monumenti sono più piccoli) e il toast parla solo di rotazione; la parola «monumenti» compare solo nella card Info «Mappa e vista 3D», a 7 card di distanza.
- Se i GLB falliscono la mappa resta viva ma l'utente non riceve alcun messaggio (solo `window.__fsmLandmarks.error`): accettabile come fallback silenzioso, ma un toast «Monumenti 3D non disponibili» sarebbe più onesto (P3).
- Cambio tema con 3D attivo: la mappa viene ricreata (`key` in `App.tsx:263`) → il 3D torna in pianta (limite già dichiarato in §11/§16); non l'ho riverificato ma resta un comportamento da conoscere.
- Primo caricamento del 3D: 540 ms in locale; in rete reale si aggiungono i chunk Three.js e 1,60 MB di GLB (lazy, fuori precache). Il toast «Vista 3D attiva» compare subito, i modelli arrivano dopo: nessun indicatore di attesa.

### 4.4 Touch ergonomics
- Aree: vedi §2; unica eccezione i 3 link del credito (P2-2). `sheet-grip` 390×44 (l'intera larghezza è trascinabile, bene); chip 44; tab 49 (overlay) / 46 (colonna); «Espandi» 77×44; card intera cliccabile 366×106; close/condividi/indicazioni 44×44; card POI 44.
- Spaziature: controlli mappa gap 8; chip gap 6–7; tabbar 3 colonne con gap 4; tra card 8; ok. Unico punto stretto: credito↔zoom a 320 (4 px).
- Testo 11 px: 29 elementi in home; pillole 11/650 con contrasto ≥ 4,8 (chiaro) e ≥ 6,3 (scuro); tab 11/600; brand-sub 11/600 uppercase; credito 11/500; FIT/3D 11/700. Nessun 12 px: il salto 11→13 è voluto. Giudizio: 11 px passa per etichette brevi e ad alto contrasto; il credito lungo è il caso limite; non userei 11 px per altro testo.
- Focus ring: verificato su tutti i controlli in sequenza Tab (outline solido brick, offset 2; card offset 1); credito ok. Canvas mappa: nessun ring (P2-5).

### 4.5 Flussi
- **Ricerca:** vedi P1-2. Nota: la ricerca filtra anche la tab «Aperto» (funziona), ma lì l'empty state è quello di «nessuna sede aperta» (P1-1/P2-3).
- **Aperto ora (chip su Mappa) dopo le 22:00:** 0 card, «Nessun risultato» + «Prova a cambiare i filtri o a cercare per indirizzo.»; il chip resta `aria-pressed=true`; subtitle «0 luoghi · 1.635 posti». Non dice «sono le 23:28, le sedi sono chiuse»: proposta: empty specifico «Nessuna sede aperta ora (23:28). 18 sedi chiuse; disattiva “Aperto ora” per vederle» con bottone. Quick win di copy/logica.
- **Aperto (tab):** vedi P2-3; il titolo «Aperto adesso» con 0 sedi aperte è semanticamente teso: l'empty dovrebbe dire «Nessuna sede aperta adesso» (lo fa).
- **Scheda sede:** Informazioni di default; Orari è la prima sezione dopo segmented; settimana a 7 giorni con «Oggi» evidenziato; fonti e validità sotto; spazi/servizi/contatti/dati/segnalazione in sequenza. Peso: la scheda è lunga (191 nodi di testo a 390) ma ordinata; il pulsante «Indicazioni» primario è subito sotto lo stato. Buono. «Valutazione» come seconda tab è poco scoperta (P3-3).
- **Voto / Segnalazione / Admin:** non eseguiti end-to-end (per non scrivere su DB non miei). Code review: voto con slider + validazione lato API; segnalazione con testo ≥ 10 caratteri, contatto opzionale, anti-spam opzionale, stato «done» con notice; admin con token in sessionStorage, tabella, accetta/scarta, filtro in attesa/tutte, empty «Nessuna segnalazione». Screenshot: `21-detail-rating-390`, `22/23-admin-*`; `37-40` errore; `41/42` caricamento/lento. Da riprendere in una passata dedicata.
- **Loading/errore:** catturati screenshot; non ispezionati visivamente né misurati nel DOM in questa passata. Da codice: avviso `role=status` centrato con credito in `.map-status-credit`; a 5 s «Caricamento lento…»; errore `role=alert`, «Riprova» 44 px, controlli/zoom/credito nascosti; recupero su `online`.
- **PWA:** manifest letto; installazione non testata (P3-4).

### 4.6 Microcopy, aria, alt
- Tono: coerente, caldo, in italiano; «Non indicato»/«Da verificare»/«Orario scaduto» onesti; «Apri la scheda di …», «Apri nelle mappe», «Segnala un problema», «Dati e verifiche» chiari.
- Refusi/coerenza: «nel prompt» (P1-3); «pulsante dell'attribuzione» (P2-6); «FIT» (P3-1); «Zoom in/out», «Map» (P2-5); doppio lessico stati (P3-2); «posti/postazioni»; «Consultata/consultata»; ordine credito (P2-6); README vecchio (P3-8).
- Numeri/date/plurali: «18 luoghi · 1.635 posti», «0 sedi aperte», «1 luogo», «1.635 postazioni», «1 valutazione / N valutazioni», «1 posto / N posti», «1 sala / N sale» corretti; date «18 dicembre 2026»; orari 24h; «Apre lunedì alle 09:00» (verificato a 23:26: lunedì 21/12).
- Alt: card photo `alt` vuoto (decorativa, la card ha aria-label), hero alt = caption/title, lightbox alt, POI photo `alt` vuoto; buono. `aria-label` card = «Apri la scheda di …» (l'ariaSnapshot mostra anche i testi figli; in focus mode lo SR annuncia solo il nome: stato/posti non sono nel nome — migliorabile con `aria-describedby` o nome più ricco, P3).
- `aria-live` «N sedi aperte su M» presente; `role=note` credito ok; `aria-pressed` ok; `aria-expanded` grip/toggle ok; `role=tablist`/`tab`/`tabpanel` ok con frecce; dialog dettaglio/lightbox con `aria-modal` e Escape; focus trap lightbox ok da codice.

---

## 5. Confronto con Apple Maps / Google Maps / PWA moderne

Cosa c'è già di «nuovo»: identità forte (terracotta + serif + carta calda), mappa tematizzata con POI colorati, foglio in vetro con snap, transizioni curate, 3D con monumenti modellati, stato apertura in tempo reale, tono editoriale. Non sembra un template.
Cosa manca per «sembrare nuova»: (1) la mappa deve respirare di più sui telefoni bassi (P2-1); (2) la ricerca deve essere tollerante e onnicomprensiva come Apple/Google (P1-2); (3) i controlli mappa devono parlare la lingua dell'utente e avere etichette chiare (P2-5, P3-1); (4) il 3D va «raccontato» con etichette/legenda/auto-inquadra (P2-4); (5) la scheda deve mostrare subito la reputazione (voto) accanto a stato e titolo (P3-3); (6) l'installazione PWA va proposta, non solo documentata (P3-4); (7) gli empty state devono essere specifici e azionabili (P1-1, P2-3); (8) i crediti devono essere toccabili e coerenti (P2-2, P2-6); (9) gerarchia Info più leggibile (P3-5); (10) piccoli dettagli di lingua (stati, zoom, FIT).

---

## 6. Proposte prioritizzate (10)

| # | Prio | Proposta | Tipo | Impatto | Effort | Rischi |
|---|---|---|---|---|---|---|
| 1 | **P1** | Chip filtri: nasconderli sulla tab «Aperto» (o applicarli davvero); azzerare `onlyOpen` entrando in Aperto | Quick win (JSX) | Alto | S | Test che contano i chip; coerenza «Tutti» |
| 2 | **P1** | Ricerca: normalizzazione accenti + categoria/stanze/POI nel haystack + empty specifico; placeholder «Cerca per nome, ente o via…» | Quick win+ (JS) | Alto | S–M | Ordine risultati; test di ricerca |
| 3 | **P1** | Togliere «indicato nel prompt» dal POI Lidl; rivedere il POI (o la sua nota) | Quick win (dato) | Medio-alto | XS | Nessuno |
| 4 | **P2** | Chip su una riga scorrevole ≤430 (fade + snap): +50 px di mappa (375: +34%) | Quick win (CSS) | Alto | S | Filtri nascosti; test header/sheetTop |
| 5 | **P2** | Credito: area attiva ≥ 32–44 px (padding trasparente) e gap ≥ 12 px; verificare 320 vs zoom | Quick win (CSS) | Alto | S | Altezza credito; 320 stretto |
| 6 | **P2** | Empty «Aperto adesso» compatto con orologio, conteggio sedi chiuse e rimando/scroll; oppure banner «0 aperte» + lista chiuse subito visibile | Quick win (copy/CSS) | Medio-alto | S | Test empty |
| 7 | **P2** | 3D: etichette per Diamanti/Ragione/Municipale + legenda «3D · 5 monumenti» + toast che nomina i monumenti + auto-inquadra al primo toggle (zoom < 14,6, reduced-motion) + POI «Vedi in 3D» | Feature (mista) | Alto | M | Test pixel 3D; camera che si muove; pesantezza etichette |
| 8 | **P2** | Tastiera/a11y: focus ring visibile sul canvas; localizzare Zoom in/out e «Map»; valutare ordine Tab (credito dopo ricerca) | Quick win (CSS/JS) | Medio | S | Test a11y/focus |
| 9 | **P2** | Info: correggere «pulsante dell'attribuzione», «tutti i controlli 44 px», «nessun maiuscolo»; aggiungere OpenMapTiles/OpenFreeMap e uniformare ordine credito; titoli card 15–17 px | Quick win (copy/CSS) | Medio | S | Nessuno |
| 10 | **P3** | Voto in testa alla scheda (media+conteggio) e slider senza default ambiguo; PWA: CTA installa + screenshot manifest; «FIT»→«Tutte»/icona; lessico stati unico; 12 px credito; icona cubo 3D | Feature/rifiniture | Medio | S–M | Scope creep; test |

### Cosa NON fare (over-engineering)
- Niente onboarding/tour modale al primo avvio (3–4 step) per il 3D: meglio etichette + legenda + auto-inquadra; il tour viene saltato e aggiunge stato da gestire.
- Niente auto-attivazione del 3D all'apertura né 3D di default: la mappa in pianta è più leggibile e veloce; il 3D resta una scelta.
- Niente sostituzione del pulsante 3D con FAB flottante o nuovo menu: i 3 controlli a sinistra funzionano; al massimo icona/label.
- Niente riscrittura del sistema di voto in recensioni/stelle con login: fuori scope; il voto 0–10 con media è coerente col prodotto.
- Niente nuovo tab «Admin» o link in tabbar: la route riservata va bene nascosta; semmai un link discreto in Info solo per chi ha il token (non necessario).
- Niente skeleton/shimmer per lista e scheda: i dati sono locali e la lista appare subito; il caricamento riguarda solo la mappa (già gestito).
- Niente mappa offline completa, tile self-hosted o nuovo fornitore: fuori scope e costi; il credito statico è la scelta giusta.
- Niente i18n multi-lingua, dark pattern di installazione, push notification, analytics, login utente.
- Niente libreria di animazione o UI kit nuovo: il CSS attuale basta; ogni dipendenza in più pesa sul precache.

---

## 7. Cosa non ho verificato (per trasparenza)

- **Ispezione visiva degli screenshot** (modello senza input immagini): giudizi estetici e di «primo impatto» basati su geometria, CSS, contrasto, non su occhio. Gli screenshot `01–42`, `50` in `.artifacts/ux-audit/shots/` sono pronti per il lead.
- **Misura 3D**: riuscita al secondo tentativo (8787 riavviato, 23:32) per il footprint a pixel; NON misurati: aspetto/leggibilità visiva dei modelli, 3D a 14,1 (default), 3D a 1440, 3D in tema scuro, 3D con foglio half/full.
- **Contrasto reale su foto** (`hero-credit` 11 px bianco su 13 foto, gradient 0,42 + text-shadow) e **lightbox-credit**: non misurato; è il punto più a rischio rimasto (da fare con pixel sampling).
- **Loading/errore**: screenshot catturati, non ispezionati né misurati nel DOM (il credito nell'avviso non è stato riverificato in questa passata; coperto da `attribution.spec.ts`).
- **Voto, segnalazione, Admin** end-to-end: non eseguiti (per non scrivere su DB non miei); solo code review e screenshot. **PWA** install/offline/update: non testati; solo manifest.
- **Stati `expired`/`unknown`** (31/12/2026, festivi): non simulati con clock finto; la doppia nomenclatura è dedotta da `StatusPill.tsx`/`hours.ts`.
- **Screen reader reale, Lighthouse, Safari/Firefox/WebKit, hardware fisico, 430/768/1440 scuro oltre al layout**: non eseguiti. Contrasto DOM non copre mappa (etichette), foto, toast, credito (fatti a parte/da fare).

---

## 8. Evidenze riproducibili (comandi e file)

- Misure layout/tap: `node .tmp/ux-audit/layout.mjs` → `.artifacts/ux-audit/layout.json` (10 config: 320/360/375/390/430/768/1440 + 3 scure).
- Contrasto DOM: `node .tmp/ux-audit/contrast.mjs` → `.artifacts/ux-audit/contrast.json` (15 stati, 1.609 nodi, 0 fail, min 4,80/6,32).
- Focus/tastiera/ARIA: `node .tmp/ux-audit/focus.mjs` → `.artifacts/ux-audit/focus.json` (sequenza Tab, outline, `ArrowRight`/`Shift+ArrowRight`, `ariaSnapshot`, hit box credito).
- Flussi Aperto/ricerca/3D: `node .tmp/ux-audit/clean.mjs` (eseguito su 8794, GET-only) e `node .tmp/ux-audit/quick.mjs` (Aperto: empty 187 px vs body 133 px; «Chiuse o da verificare» a y 851,6; 18 card; chip Biblioteca → 18 card; ricerca; 3D ready 540 ms, 5/5, diff 3.024 px; etichette).
- Haystack ricerca offline: `node -e "…"` su `data/venues.json` → aula 0, sala 0, universita 0, università 18, dipartimento 5, via 15, biblioteca 7.
- Screenshot: `01–10` home (390 light/dark, 1440 light/dark, 320/360/375/430/768, 320 dark); `11–14` Aperto; `15–17` Info; `18–21` dettaglio/rating; `22–23` Admin; `24–31` 3D (390/1440, z15.2); `32–33` 2D z15.2; `34` foglio pieno; `35–36` ricerca vuota; `37–40` errore; `41–42` loading/lento; `50` focus credito; diff 3D `d3-a.png`/`d3-b.png`.
- Nota ambiente: 8787 è caduto ~23:27 ed è stato riavviato dal lead; la prima misura 3D è fallita per il server giù, la seconda (23:32) è riuscita. 8797 (mio, `DATA_DIR=.tmp/audit-ux`) è caduto con la stessa ondata; 8794/8795/8796 erano occupati da altri agenti/worker. Nessuna scrittura su 8787; 8794 usato solo per GET e ricerca client-side.

---

## 9. Verdetti

- **Pubblicabilità tecnica:** non giudicata qui (demandata a §15/§16 e CI); dal lato UX/UI **non ci sono blocchi P0**.
- **Pronto per il go-live?** Sì, **dopo** i tre P1 (P1-1 chip Aperto, P1-2 ricerca, P1-3 «nel prompt») e idealmente P2-2 (tap area credito) e P2-6 (copy Info): sono tutti S/XS, a basso rischio, senza nuove dipendenze.
- **«Sembra nuova»?** Sì nella direzione giusta: identità, mappa e foglio hanno carattere; il salto successivo è nella **scoperta** (3D/monumenti, ricerca, voto) e nella **respirazione della mappa** sui telefoni bassi, non in altro restyling.
- **Voto complessivo: 8,2/10** — con P1 chiusi e P2-1/P2-4 fatti, il potenziale è 9+; senza, resta un prodotto bello ma con due attriti che il committente noterà al primo uso (filtri su Aperto, ricerca «aula»).
