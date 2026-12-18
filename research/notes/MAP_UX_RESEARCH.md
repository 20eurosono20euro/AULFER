# Ricerca UX/UI per il restyling — sintesi operativa

Data: 16–18 dicembre 2026. Scopo: capire come i servizi migliori presentano mappe e luoghi, colmare il divario e tradurre i risultati in decisioni di design concrete per Ferrara Study Map.

La ricerca di dettaglio è in [`research/design/COMPARISON.md`](../design/COMPARISON.md) (schede per servizio, con URL e data di consultazione) e [`research/design/PATTERNS.md`](../design/PATTERNS.md) (10 pattern, 5 anti-pattern, design system, checklist di valutazione). Qui stanno il metodo, i risultati e **cosa è stato deciso e realizzato**.

## 1. Metodo e limiti

- Servizi studiati: Apple Maps (web, DOM osservato a 1440×900 e 390×844 + linee guida HIG su sheet, sidebar, tab bar, accessibilità), Google Maps (mobile e desktop), mappe universitarie (Unife, Unipd), Affluences (occupazione sale studio), Comune di Ferrara (assenza di WebGIS pubblico verificata), base cartografica `liberty` di OpenFreeMap.
- Nessun input immagini disponibile durante la ricerca: nessuno screenshot è stato «guardato». Le osservazioni vengono da DOM, computed style, testi e misure (`getBoundingClientRect`), non da giudizi estetici visivi. I limiti sono dichiarati in entrambi i documenti.
- Le affermazioni sono marcate *osservato* / *dedotto*; ciò che non è stato verificato (es. app native, Studo) non è citato come fonte.

## 2. Che cosa fanno bene i riferimenti

1. **Apple Maps**: mappa desaturata quando il contenuto è ricco; scheda luogo larga ~386 px; controlli 44×44 su mobile (36×36 su desktop); popover in vetro `rgba(255,255,255,0.8)` con raggio 10 px; sheet come «compito contestuale»; contenuto che scorre sotto la sidebar. La ricerca web non è un input vero: da non copiare per l accessibilità.
2. **Google Maps**: barra di ricerca 48 px, scheda a tutto schermo con hero 16:9, titolo 22 px, 5 azioni equivalenti (nessuna CTA primaria: da evitare), sidebar desktop ~408–424 px.
3. **Unife / Unipd**: tabella orari statica con data di aggiornamento e link mappa 65×24; nessuna mappa interattiva, nessuno stato in tempo reale, orari in PDF; Unipd demanda l affluenza a una terza parte (Affluences). È il divario che il nostro prodotto copre.
4. **Affluences**: comunica l occupazione in tempo reale; noi non abbiamo quel dato e non lo inventiamo: mostriamo solo lo stato rispetto agli orari pubblicati, con fonti e data.
5. **Comune di Ferrara**: nessun WebGIS pubblico verificato; directory di POI. I nostri 4 POI (Duomo, Castello, Stazione, Lidl) coprono i riferimenti utili senza trasformare la mappa in una guida turistica.

## 3. Gap analysis rispetto al prodotto precedente (15/12/2026)

| Area | Prima | Problema |
| --- | --- | --- |
| Identità | pin generico bianco su tessera terracotta, wordmark di sistema | marchio poco distintivo, tipografia dipendente dal sistema operativo |
| Cartografia | stile pubblico `liberty` (acqua `#9ebdff`, verde `#d8e8c8`, strade gialle) | saturazione alta, poco «premium», POI commerciali rumorosi |
| Layout mobile | tarato su 375×667: su schermi bassi (`max-height: 640px`) controlli mappa e stato venivano **nascosti**; su 320×568 restava una striscia di 40 px | funzioni perse sui telefoni piccoli; compromesso non accettabile |
| Layout orizzontale | restava il foglio sovrapposto anche a 568×320 | mappa ridotta a una fessura, controlli coperti |
| Tipografia | stack di sistema (segue l OS: resa diversa su Linux/Android/iOS) | gerarchia debole, titoli poco caratterizzati |
| Controlli mappa | zoom 29×29 px (poi 40×40), attribuzione espansa che copriva lo zoom su schermi piccoli | tap target e collisioni |
| Dettaglio | tab come chip, rating nascosto dietro un tab, nessun focus trap nel lightbox | accessibilità e discoverability |
| Stato mappa | nessuna gestione dell errore: restava «Caricamento…» per sempre | resilienza |

## 4. Decisioni prese (e dove sono realizzate)

| # | Decisione | Realizzazione |
| --- | --- | --- |
| 1 | Mappa «muta» e calda, in stile Apple Mappe | `public/map-style.json` (terra `#f8f4ec`, acqua `#c2dbe6`, parchi `#dce7cf`, edifici `#ede5d8`, strade bianche con cordolo caldo, POI filtrati) — vedi `research/map/MAP_STYLE_NOTES.md` |
| 2 | Layout adattivo per spazio disponibile, non per modello | `src/styles.css`: overlay sotto 760 px in verticale; colonna (pannello + mappa + tab in basso) da 760 px o in orizzontale con altezza ≤ 620 px; nessuna funzione nascosta |
| 3 | Foglio a 3 posizioni con altezze fluide e mai sopra i controlli | `BottomSheet.tsx`: peek `clamp(196px, 38vh, 232px)`, half `min(52vh, 100% − nav − header − 122px)`, full `100% − nav − header`; `useLayoutEffect` per aggiornare `--sheet-h` nello stesso frame; drag con ref e click post-drag soppresso |
| 4 | Header misurato, non ipotizzato | `AppBar.tsx` con `ResizeObserver` → `--header-h` su `:root`; i controlli mappa usano `--map-top` |
| 5 | Una CTA primaria per scheda | «Indicazioni» (terracotta); «Chiama» e «Sito» secondarie |
| 6 | Ricerca vera e accessibile | input `type=search` 46 px, etichetta sr-only, font 16 px (niente zoom iOS), anello di focus, pulsante di cancellazione |
| 7 | Stato sempre testuale + colore | pillole con punto colorato e testo; colori mappa allineati ai token |
| 8 | Tipografia editoriale con font locali | Inter (UI) + Instrument Serif (marchio, titoli, numero valutazione); OFL, nessun CDN, preload |
| 9 | Marchio originale | libro-segnaposto su tessera terracotta; `BrandMark`, favicon, icone PWA, OG image — `docs/BRAND.md` |
| 10 | Tabella orari leggibile e «oggi» evidente | `.week` con riga `today` in terracotta tenue, cifre tabulari |
| 11 | Controllo segmentato per Informazioni/Valutazione | `.segmented` con `role=tablist/tab`, frecce ←/→, pannelli `role=tabpanel` |
| 12 | Lightbox modale vero | focus all apertura, trap su Tab, ripristino su `.hero-zoom`, Escape in due livelli |
| 13 | Errore mappa gestito | stato `error` con avviso `role=alert`, pulsante «Riprova» (44 px), controlli inutili nascosti; nessun loop di caricamento |
| 14 | Attribuzione discreta ma raggiungibile | controllo compatto in basso, mai sopra foglio o controlli, espandibile al tocco, con focus visibile |
| 15 | Mappa 3D reale | toggle a strati: pitch 57°, bearing −21°, estrusione `building-3d`, ritorno in pianta; dettagli e misure in `research/map/MAP_STYLE_NOTES.md` |
| 16 | Design system condiviso | token in `src/styles.css` (colori, raggi, ombre, spaziature, font, movimento); contrasto AA verificato — `docs/QA.md` |
| 17 | Tema chiaro/scuro automatico | come Apple Mappe: segue il dispositivo (`prefers-color-scheme`), cambia a runtime, con scelta esplicita in Info (Automatico/Chiaro/Scuro) e mappa notturna dedicata; contrasto AA in entrambi i temi — `docs/QA.md` §11 |
| 18 | 3D chiara e verificata | pulsante «3D» con etichetta, inclinazione 57°, edifici estrusi con rampa per altezza, gesti documentati (due dita, Ctrl/tasto destro, Maiusc+frecce), toast corretto, round-trip con la scheda — `docs/QA.md` §12 |

## 5. Anti-pattern evitati

- **Mappa urlata**: palette desaturata e POI commerciali filtrati; i marker dell app restano l unico elemento saturo.
- **Cinque azioni equivalenti**: una sola CTA primaria; le altre sono secondarie.
- **Tabella senza mappa**: la mappa è il piano principale; l elenco è integrato nel foglio e ordinabile per distanza.
- **Occupazione inventata**: non mostriamo percentuali di affollamento; mostriamo solo ciò che le fonti pubblicano.
- **Controlli sopra il foglio o testo grigio sotto i 14 px**: controlli sopra il foglio mai (verificato su 16 viewport); il testo più piccolo dell interfaccia è 11 px solo per etichette di tab, sottotitolo, pillole, crediti e intestazioni; i testi secondari sono 13 px; il corpo 15 px; la scala è chiusa a 8 dimensioni (11/13/15/16/17/22/28/36 px) e i raggi a 6 valori (10/12/16/22/28/999); contrasto minimo 4,80:1 su tutta la UI; tutte le etichette della mappa sono ≥ 5,2:1.

## 6. Criteri di valutazione per il MASTER (1–10)

La checklist completa è in `research/design/PATTERNS.md` §5 e viene applicata in `MASTER_REVIEW.md`: identità e coerenza; qualità cartografica (2D e 3D); gerarchia tipografica; layout e respiro; comportamento responsive su tutti i dispositivi; leggibilità/contrasto; accessibilità (focus, nomi, ruoli, tap target); micro-interazioni; chiarezza dei dati (fonti, «Non indicato», stato); qualità del codice; documentazione. Soglia di approvazione: **> 9/10**.

## 7. Cosa resta da migliorare (onestà)

- Nessuna verifica visiva umana né test su dispositivi fisici: le valutazioni estetiche sono basate su misure e artefatti; un occhio umano può sempre trovare raffinamenti.
- La mappa 3D non è stata provata su GPU integrate o telefoni di fascia bassa: prestazioni non misurate.
- Il tema scuro non esiste (scelta: interfaccia solo chiara, marchio utilizzabile su entrambi i fondi).
- La valutazione della community è dietro il tab «Valutazione»: discoverability migliorabile con un riepilogo nella scheda, ma richiede una chiamata API aggiuntiva e non è stata introdotta per non rischiare regressioni.
- I font locali aggiungono ~90 KB al precache: accettabile, ma è un compromesso rispetto allo stack di sistema.
