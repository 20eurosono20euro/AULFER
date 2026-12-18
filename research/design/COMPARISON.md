# COMPARISON — come i servizi simili presentano mappa e interfaccia

> Ricerca per il restyling Apple-style di Ferrara Study Map · `design-researcher` · **2026-12-16**
> **Limite dichiarato**: non ho input immagini, quindi **non ho fatto verifiche visive**. Tutto ciò che segue è
> *osservato* via DOM/ARIA/computed style (Chromium headless, viewport 1440×900 e 390×844, locale it-IT) oppure
> *dedotto*. Nessuno screenshot è stato acquisito o valutato.

## Metodo

- Pagine web osservate con browser reale (Playwright/Chromium già presente in `node_modules`): geometrie dei pannelli,
  ruoli ARIA, ombre, raggi, font, dimensioni dei tap target.
- Linee guida lette sui **mirror Markdown** di Apple HIG (`https://developer.apple.com/design/human-interface-guidelines/<slug>.md`),
  perché le pagine HTML sono solo-JS e non leggibili: `maps.md`, `sheets.md`, `sidebars.md`, `tab-bars.md`, `accessibility.md`.
- Palette cartografica reale letta dallo stile locale `research/liberty-style.json` (= OpenFreeMap Liberty, `https://tiles.openfreemap.org/styles/liberty`).
- **Non osservato**: Material 3 (m3.material.io richiede JS, non citato), Studo app interna, app native iOS/Android.

## Tabella sinottica

| Servizio | Layout | Gerarchia | Palette mappa | Controlli | Ricerca/filtri | Stato aperto/chiuso | Foto | Mobile |
|---|---|---|---|---|---|---|---|---|
| Apple Maps web | sidebar sx ~386px + card; sheet su mobile | mappa dominante, card contestuale | muted/desaturata | zoom 36×36 dx-basso; tipo mappa + posizione 44×44 dx-alto | campo ricerca custom (non `<input>`) | testo + orari nel dettaglio | hero + thumb | sheet basso scrollabile |
| Google Maps | sidebar sx ~408px; **full-screen** su mobile | foto hero → titolo → azioni → sezioni | satura, colori forti | toolbar 44-56px | role=search 390×48, chip categoria | “Aperto/Chiuso” + orari | foto 390×240 | scheda a tutto schermo |
| Unife (istituzionale) | pagina tabellare | tabella testuale | assente | assente | assente | orari statici, nessun live | assenti | tabella che scrolla |
| Unipd “Aule studio” | elenco per zona + link “Mappa” per zona | zone → sedi | mappa esterna, non embedded | link testuali 65×24 | filtri per zona | orari PDF + prenotazione su app terza | assenti | lista lunga |
| Affluences | ricerca istituzione + scheda affluenza | ricerca → luogo → affluenza/book | n/d | n/d | combobox con autocomplete | **affluenza real-time** dichiarata | n/d | app-first |
| Studo | campus app (suite) | moduli | n/d | n/d | n/d | presenze/ID digitale | n/d | app-first |
| Comune di Ferrara | directory POI paginata (9/pagina) | categorie → schede | **nessuna mappa interattiva verificata** | modulo segnalazioni | ricerca del sito | assente | assenti | lista |

## 1. Apple Maps (web) — osservato

`https://maps.apple.com/?ll=44.8378,11.6198&z=14&q=Ferrara` (consultato 2026-12-16).

- Font: `"SF Pro", -apple-system, BlinkMacSystemFont, …`; body `#f1f1f1`.
- Desktop: sidebar con toggle 30×30 a `x=160`, card luogo da `x=211` a `597` (~**386px**), chiusura 30×30,
  paginazione interna ‹ › 17×17. Controlli mappa: **36×36** in colonna a destra (zoom in basso, tipo mappa/posizione in alto).
- Mobile (390×844): gli stessi controlli diventano **44×44** (hit area iOS), il dettaglio è un pannello inferiore
  con chiusura in alto a destra (`Chiudi` 30×30 a y=773) e contenuto che continua oltre il viewport (frecce a y=1049) →
  **dedotto**: sheet scrollabile a più altezze, non modale a schermo intero.
- Popover: `rgba(255,255,255,0.8)` (materiale traslucido), raggio **10px**, ombra `0 -2px 20px rgba(0,0,0,.1), 0 0 12px rgba(0,0,0,.1)`.
- La barra di ricerca **non è un `<input>` né `[role=search]`**: è un componente custom → *dedotto* che Apple eviti di esporre
  il campo finché non lo si attiva (ricerca “a comparsa”). Per l'accessibilità è un modello da **non** copiare alla lettera.
- HIG `maps.md`: mappa interattiva; la mappa **si desatura quando il contenuto informativo è ricco** (default saturo, *muted* in contesti info-dense);
  ricerca + filtri per categoria sopra la mappa. HIG `sidebars.md`: sidebar sul lato guida, spazio ampio, contenuto visivamente ricco
  che **scorre sotto** la sidebar. HIG `sheets.md`: lo sheet è un compito *circoscritto* e legato al contesto, non una pagina.

## 2. Google Maps — osservato

`https://www.google.com/maps/place/Ferrara/@44.838,11.62,14z?hl=it` (2026-12-16).

- Font `Roboto, Arial, sans-serif`. Mobile 390×844: barra `[role=search]` a `(8,4)` **390×48**; menu 56×52, “Cerca” 48×52, “Chiudi” 54×50.
- Scheda luogo **a tutto schermo** sopra la mappa: foto hero 390×**240** (16:9 circa), titolo **22px/400**, sottotitolo 14px,
  riga di **5 azioni** icona+label 69×68 (Indicazioni, Salva, Nelle vicinanze, Invia al telefono, Condividi), sezioni con heading **16px/500**,
  “Vedi altro” ghost, footer con scala 500 m e link legali a **12px**. Pulsante “Comprimi il riquadro laterale” 23×48.
- Desktop: sidebar sinistra ~**408-424px** (controllo di collasso a `x=406`), campo ricerca 392px nella barra superiore.
- Gerarchia: la mappa resta visibile dietro, ma il contenuto vince sulla mappa; le azioni sono tutte sopra la piega → *dedotto*:
  costo di scansione alto (5 target uguali, nessuna CTA primaria).

## 3. Servizi universitari italiani — osservato

**Unife** — `https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio` (200, “ultimo aggiornamento 15/12/2026”):
tabella statica (indirizzo, sale/piani, posti, climatizzazione SI/NO, chiusure). **Nessuna mappa, nessun dato di occupazione live.**
Percorso istituzionale verificato: `https://www.unife.it/it/studiare/biblioteche`.

**Unipd** — `https://www.unipd.it/aule-studio` (200, reso con browser): pagina raggruppata per **zona**
(Centro storico, Area Piovego, Area ospedali, Agripolis, Piazzola sul Brenta, Rovigo, Vicenza, Chioggia); ogni zona ha un link testuale
“**Mappa**” 65×24 (nessuna mappa embedded: 0 `<canvas>`, nessuna libreria cartografica nel DOM). Orari in PDF. I ~2.500 posti delle biblioteche
sono prenotabili **solo tramite l'app di terze parti Affluences**. → *dedotto*: l'ateneo delega l'occupancy a un'app esterna,
perdendo contesto e identità.

**Affluences** — `https://affluences.com/en/` (200): “Know how busy your favorite places are **in real-time** and book in no time”,
ambito musei/biblioteche/piscine, ricerca come `input type=search role=combobox aria-autocomplete=list` (pattern accessibile corretto).

**Studo** — `https://studo.com` (200): suite campus (Campus App, Digital ID, presenze digitali, newsroom, survey); la pagina `/en/features` è 404.
→ *dedotto/da verificare*: non ho osservato una UI di mappa o di occupazione aule.

## 4. Mappe civiche — osservato

**Comune di Ferrara**: non ho trovato un WebGIS pubblico funzionante. `https://sit.comune.fe.it/` è la pagina di default Apache;
`mappe.`/`webgis.comune.fe.it`, `sit.comune.ferrara.it` non rispondono. La directory `https://www.comune.ferrara.it/it/vivere-il-comune/tutti-i-luoghi`
è una lista di schede POI paginata (**9 per pagina**) senza cartografia; le segnalazioni passano da `https://servizi.comune.ferrara.it/it/new-issue`.
→ *dedotto*: a Ferrara **non esiste** un riferimento civico interattivo da imitare; l'originalità del progetto non è a rischio.

## 5. Base cartografica — osservato (stile Liberty locale)

`research/liberty-style.json`: sfondo **`#f8f4f0`** (carta calda, già vicina al brand), parchi `#d8e8c8`, prato `rgba(176,213,154,1)`,
residenziale `hsla(35,57%,88%,0.49)` (beige caldo), edifici `hsl(35,8%,85%)` ≈ `#dbd5cc`, acqua `rgb(158,189,255)` = `#9ebdff`,
strade minori `#fff`, secondarie `#fea`, autostrade `#fc8`, casing `#e9ac77`, confini `hsl(0,0%,70%)`. Taglio da **muted**:
l'acqua è troppo blu e le strade troppo arancio per una UI Apple-style (vedi `PATTERNS.md`, P1).

## Cosa manca a ciascuno (sintesi)

- Apple: ricerca poco accessibile, nessun conteggio posti, sheet non “educato” al contesto universitario.
- Google: 5 azioni equivalenti, densità e colore aggressivi, footer illeggibile.
- Unife/Unipd: nessuna mappa unificata, nessun live, occupancy delegata.
- Comune: nessuna cartografia.
→ Il vuoto da occupare: **mappa unica + stato live + sheet leggero + identità Ferrara**, che è esattamente il perimetro di questo prodotto.