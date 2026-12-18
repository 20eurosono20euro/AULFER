# Audit prestazioni, bundle, 3D e PWA — Ferrara Study Map

**Build misurata:** `dist/` 18/12/2026 **22:11** — `index-DAwiBQOT.js` 1.434.917 B, `index-nb7mav37.css` 112.737 B, 5 GLB 1,60 MB, precache 25 voci in `sw.js`.
**Strumenti:** `scripts/perf-audit.mjs` (Playwright standalone + Node `fs/zlib/http/child_process`; nessuna dipendenza nuova), Chromium headless 143 (Playwright 1.66.0), Node 22.23.2, Linux Fedora.
**Dati grezzi:** `.tmp/perf-audit/report.json` (sezioni `weights, load, throttle, 3d, pwa, api`), screenshot `.tmp/perf-audit/shots/`.
**Esito sintetico:** nessun P0. Build funzionante, 3D lazy e fallback ok, PWA/offline ok (seconda visita 27/27 risposte dal SW, 0 richieste di rete; 3D già visto offline pronto in 0,77 s). I problemi sono di **peso e rete lenta** (P1): su 3G reale il primo paint arriva a 33 s e la mappa a 54 s sul server locale non compresso; tre voci dominano — foto 640 px per miniature da 62 px (409 KB al primo load), tessere+glifi (≥544 KB wire / 1,13 MB decodificati) e precache che include 3 icone (249 KB) non dichiarate; i GLB sono comprimibili del 90% (verificare che Cloudflare li comprima) e Diamanti è il 62% dei modelli.

---

## 0. Ambiente, metodo e limiti dichiarati

- **Server 8787**: usato in sola lettura per la prima sonda (390 light, 3G) e per il log accessi? No: il log accessi è stato preso sul server di audit. **Durante l'audit 8787 è caduto** (osservato `ERR_CONNECTION_REFUSED` alle 23:28, non per causa di questo audit); il lead lo ha riavviato alle ~23:53. Le sezioni `3d`, `pwa`, `api`, `load`, `throttle` sono state quindi eseguite su un **server di audit** con lo stesso `server/index.ts` e lo stesso `dist/` (`http://127.0.0.1:8798`, `DATA_DIR=.tmp/audit-perf`, `ADMIN_TOKEN=auth-audit-token-1234567890`). Le porte 8794/8795/8796 erano occupate da altri processi della sessione (`ss`: 8794/8795 node, 8796 workerd); lo script ha usato 8798 (API/base), 8799 (SW update), 8800 (brotli). I numeri `load`/throttle sono confrontabili con 8787 (stesso codice, stesso `dist/`), ma **non sono letteralmente su 8787**; la prima sonda su 8787 (FCP 112 ms, mappa 783 ms, 27 risposte) è coerente.
- **Nessuna compressione sul server Node** (`server/index.ts` non imposta `Content-Encoding`): le misure 4G/3G descrivono il caso peggiore "raw". Cloudflare Pages comprime automaticamente i tipi testuali (brotli/gzip) — **non verificato qui** (nessun deploy): le stime con brotli sono calcolate dai byte, non misurate.
- **Throttle CDP**: `Network.emulateNetworkConditions` sul target pagina. **Caveat importante**: le fetch originate dal Service Worker possono non essere soggette al throttle. Prova: in 4G, 2,35 MB di asset 3D sono stati serviti in 0,89–0,99 s (impossibile a 200 KB/s). I tempi 3D sotto throttle **non sono validi** come misura di rete lenta; il 3G 390 (sonda su 8787) è coerente con il throttle per JS/worker/tessere ma resta una singola esecuzione. Per il 3D su rete lenta serve un throttle a livello browser/SW (o `tc`), non fatto.
- **Headless + SwiftShader** (nessuna GPU reale): i frame 3D in movimento (9–13 render in 2 s) non sono rappresentativi di un telefono; il carico CPU è di una macchina condivisa con altri agenti (varianza alta: long task 390 light 1.067 ms vs 1440 light 197 ms nella stessa run).
- **Non misurato / non verificato**: 3G 1440 e dark sotto throttle; variante brotli 4G/3G (solo stime); 3D su rete lenta con throttle valido; heap dopo lo spegnimento del 3D; 3D attivato prima che il SW prenda il controllo su rete lenta (rischio cache); Lighthouse/INP reali; dispositivi fisici (iOS/Safari, Android); Cloudflare reale (brotli, `_headers`, cache edge); 4G/3G API (errore CDP nel runner, vedi §5); `content-visibility` non implementato né misurato. Una sola esecuzione per scenario (niente mediana).

---

## 1. Pesi: cosa scarica l'utente

### 1.1 `dist/` — 60 file, 7.917.261 B (7,55 MiB)

| Gruppo | File | Raw (B) | gzip (B) | brotli q11 (B) | Note |
| --- | ---: | ---: | ---: | ---: | --- |
| HTML (`index.html`) | 1 | 2.907 | 1.101 | 872 | preload 2 font, manifest, icone |
| **JS iniziale** (`index-DAwiBQOT.js`) | 1 | **1.434.917** | 395.157 | **326.125** | React + MapLibre + app; −77,3% in brotli |
| **Worker MapLibre** | 1 | **524.620** | 151.710 | **125.031** | parte del precache |
| CSS (`index-nb7mav37.css`) | 1 | 112.737 | 19.205 | 15.930 | design system + MapLibre |
| Chunk 3D (fuori precache) | 3 | **745.795** | 191.091 | **157.464** | `three.core` 370.768 (br 79.422), `three.module` 330.760 (br 66.560), `GLTFLoader` 44.267 (br 11.482) |
| Stili mappa (`map-style*.json`) | 2 | 120.933 | 8.531 | 7.184 | 60.471 + 60.462; 54 layer ciascuno |
| Font woff2 | 3 | 91.528 | — | — | Inter 48.368; Instrument Serif 21.032; Italic 22.128 |
| Licenze font (OFL txt) | 2 | 8.785 | 3.942 | 2.846 | nel precache |
| **Foto WebP** | 26 | **2.471.504** | — | — | 13×640 = 559.812; 13×1200 = 1.911.692 (fuori precache) |
| **Modelli 3D** | 6 | **1.609.519** | 314.186* | 168.845* | 5 GLB 1.604.168 + manifest 5.351 (fuori precache) |
| Icone/immagini | 7 | 658.403 | — | — | `og-image.png` 397.410; `icon-512` 134.597; `icon-maskable-512` 96.555; `icon-192` 17.811; apple-touch 9.534; favicon-32 1.440; favicon.svg 1.056 |
| Notice terze parti | 1 | 101.658 | 12.042 | 8.876 | nel precache |
| SW + workbox | 2 | 26.119 | 9.161 | 8.241 | `sw.js` 3.808 + `workbox-4e9e9954.js` 22.311 |
| `workbox-window` | 1 | 5.653 | 2.199 | 1.950 | nel precache |
| Altro (`_headers`, `_routes.json`) | 2 | 1.224 | 622 | 544 | |

\* gzip/brotli dei modelli: **GLB 1.604.168 B → gzip 312.186 B (−80,5%) / brotli q11 167.465 B (−89,6%)**. Diamanti 996.064 → gz 174.893 / br 90.860. Castello 256.148 → gz 59.630 / br 32.196. I GLB sono quindi molto comprimibili (non sono rumore: float ripetuti/strutturati), ma **vanno serviti compressi**: il server Node li serve raw con `application/octet-stream` (MIME senza `.glb`), Cloudflare potrebbe non comprimerli → da verificare al deploy (`curl -I -H 'Accept-Encoding: br'` su un GLB).

**Top foto 1200** (bytes): complessi-santa-maria 263.858; duomo 245.482; darsena-city 185.728; biblioteca-lettere 173.098; castello-estense 168.246; biblioteca-economia 158.746; dipartimento-giurisprudenza 158.188; biblioteca-chimico-biologica 129.702; dipartimento-economia 114.126; stazione 100.256. **Top 640**: complessi-santa-maria 70.850; darsena-city 51.612; dipartimento-giurisprudenza 47.718; biblioteca-economia 46.818; biblioteca-lettere 45.786; castello-estense 43.568; dipartimento-economia 38.998; biblioteca-chimico-biologica 32.984; stazione 31.746; giurisprudenza 29.070.

### 1.2 Primo 3D: quanto costa davvero

| Voce | Raw | Con brotli (se CF comprime) | Con gzip |
| --- | ---: | ---: | ---: |
| Chunk `three.core`+`three.module`+`GLTFLoader` | 745.795 | 157.464 | 191.091 |
| 5 GLB | 1.604.168 | 167.465 | 312.186 |
| `manifest.json` | 5.351 | ~1.000 (stima) | ~1.100 |
| **Totale primo 3D** | **2.355.314 B (2,25 MiB)** | **~326.000 B (~0,31 MiB)** | **~504.000 B (~0,48 MiB)** |

- Il "~2,3 MB" dei documenti è il costo **raw** (2,25 MiB): vero sul server locale e sul primo 3D se Cloudflare non comprime i GLB. Con brotli su GLB+chunk il costo scende a **~0,33 MB (−86%)**; con solo chunk compressi e GLB raw a ~1,77 MB.
- Diamanti da solo è **996.064 B = 62,1% dei GLB** e **42,3% del primo 3D raw**; 12.838 triangoli e 38.118 vertici (vs Castello 4.568 tri / Duomo 701 / Ragione 2.258 / Municipale 3.335). Tutti i GLB usano `POSITION`+`NORMAL` float32 (24 B/vertice) e indici uint16; il 96% del peso è geometria, nessuna texture.
- **Quantizzazione** (posizione int16 6 B + normale int8 padded 4 B = 10 B/vertice vs 24): −14 B/vertice × 59.846 vertici = **−837.844 B (−52% del raw GLB)**; Diamanti 996 KB → ~462 KB. Con brotli già attivo il guadagno residuo è minore. **Semplificazione**: Diamanti a ~4k tri (come gli altri) dimezzerebbe/ridurrebbe di ~2/3 la sua geometria; utile soprattutto se i GLB viaggiano raw.
- **Verifica da fare al deploy (P1)**: `Content-Encoding` di `.glb` e `model/gltf-binary` su Cloudflare; se assente, o si precomprime/cambia content-type, o si quantizza/semplifica (Diamanti in primis).

### 1.3 Precache reale vs documentato — **discrepanza**

Parse di `dist/sw.js` (`precacheAndRoute([...])`) e verifica della Cache Storage dopo una visita reale:

| | Documentato (QA §2, ARCHITECTURE §…) | Reale (misurato) |
| --- | --- | --- |
| Voci in `sw.js` | 25 | **25** |
| URL unici | 25 | **22** |
| Duplicati | — | `apple-touch-icon.png`, `favicon.svg`, `manifest.webmanifest` (stessa revision; Workbox deduplica) |
| Byte | 2.365,30 KiB (2.422.067 B) | **2.671.102 B = 2.608,50 KiB = 2,55 MiB** |
| Icone `/icons/icon-*.png` | "escluse" | **incluse: 3 file, 248.963 B (243,1 KiB)** |

- Il valore 2.365,30 KiB corrisponde alla somma **senza le 3 icone** (2.422.139 B; −72 B di scarto, trascurabile). La causa: `vite-plugin-pwa` ha `includeManifestIcons: true` di default e aggiunge le icone del manifest **dopo** `globIgnores`, quindi `**/icons/icon-*.png` non le esclude. La Cache Storage reale contiene **22 voci / 2.671.102 B**.
- **Impatto**: +249 KB (243 KiB) e +3 richieste nell'installazione del SW; su 3G raw ~+5 s di banda contesa col primo caricamento; su CF con brotli ~0 (PNG non comprimibili). Inoltre le 3 icone non servono al primo paint (servono al prompt d'installazione).
- **Raccomandazione**: o `includeManifestIcons: false` (precache 19 voci, 2.422.139 B = 2.365,37 KiB, coerente coi doc; risparmio 249 KB/install) oppure aggiornare i documenti a 22 voci / 2.608,50 KiB includendo le icone; deduplicare `includeAssets` (favicon/apple-touch già in `globPatterns`) per togliere i 3 duplicati dall'array.

**Cosa NON è precachato** (38 file, 5.246.159 B = 5,00 MiB): foto 2.471.504; GLB 1.604.168; chunk 3D 745.795; `og-image.png` 397.410; `sw.js`+`workbox-*` 26.119; `_headers` 1.163. `models/landmarks/manifest.json` (5.351) è invece nel precache; GLB no. Runtime cache: `fsm-photos` (40 voci/30 g), `fsm-map-tiles` (400 voci/14 g), `fsm-map-style` (SWR), `fsm-3d-runtime` (12/30 g), `fsm-landmarks` (20/30 g).

---

## 2. Caricamento (unthrottled) — 390×844 e 1440×900, chiaro/scuro, 1ª e 2ª visita

Misure su server di audit 8798 (stesso `server/index.ts`/`dist/`; 8787 caduto durante la run), Chromium headless, 1 esecuzione per scenario, rete tessere reale (openfreemap). Tempi in ms; FCP/LCP/DCL/load da Navigation Timing/PerformanceObserver; **mappa pronta** = `data-map="ready"` + `__fsmMap.loaded()` (poll 100 ms → ±100 ms; prima visita = commit + attese; 2ª visita da SW). `LCP` = `SPAN.card-title` (10.222 px) in tutti gli scenari; il canvas della mappa non è candidato LCP.

| Scenario | Visita | TTFB | FCP | LCP | DCL / load | Card visibili | Mappa pronta | Long task (>50 ms) | Heap `perf.memory` | Rete (risposte / byte noti / dal SW) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: | --- |
| 390×844 light | 1ª | 3 | **112** | 112 | 83 / 83 | ~0,15 s (18 card; 2 in viewport) | **~0,85–1,0 s** | 13 task, 1.067 ms, max 261 | 20,3 MB | 27 / 3.163.793 B* / 8 (tessere) |
| 390×844 light | 2ª (SW) | 1 | 84 | 84 | 52 / 52 | ~0,05 s | **~0,55 s** | 2 task, 204 ms, max 122 | 32,2 MB | 27 / 0 di rete** / 27 |
| 390×844 dark | 1ª | 2 | 108 | 108 | 77 / 78 | ~0,15 s | **~0,75–0,9 s** | 10 task, 695 ms, max 154 | 23,9 MB | 27 / 3.163.784 B* / 8 |
| 390×844 dark | 2ª (SW) | 1 | 88 | 88 | 53 / 53 | ~0,05 s | **~0,58 s** | 3 task, 270 ms, max 133 | 31,0 MB | 27 / 0 di rete** / 27 |
| 1440×900 light | 1ª | 2 | 128 | 128 | 95 / 95 | ~0,15 s (18 card; 5 in viewport) | **~0,7–0,9 s** | 2 task, 197 ms, max 122 | 23,2 MB | 27 / 3.163.793 B* / 8 |
| 1440×900 light | 2ª (SW) | 1 | 80 | 80 | 43 / 43 | ~0,05 s | **~0,6 s** | 2 task, 209 ms, max 131 | 24,2 MB | 27 / 0 di rete** / 27 |
| 1440×900 dark | 1ª | 2 | 144 | 144 | 106 / 107 | ~0,15 s | **~0,5–0,7 s** | 3 task, 259 ms, max 127 | 26,3 MB | 27 / 3.163.784 B* / 8 |
| 1440×900 dark | 2ª (SW) | 1 | 80 | 80 | 43 / 43 | ~0,05 s | **~0,5 s** | 2 task, 191 ms, max 116 | 22,4 MB | 27 / 0 di rete** / 27 |

\* Byte "pagina" note (content-length): HTML 2.907 + JS 1.434.917 + CSS 112.737 + worker 524.620 + 2 font 69.400 + stile 60.471/60.462 + workbox-window 5.653 + **10 foto 640 = 409.160** + **4 tessere vettoriali 543.928**; i 4 glifi PBF non espongono content-length (dimensione decodificata in cache: 8 voci tiles+glifi = 1.128.600 B) → il wire esterno è ≥ 544 KB. **Il totale di rete della prima visita è più alto**: il SW installa il precache in background; dal log accessi (8798, 390 light) sono **38 richieste all'origine** (18 della pagina + 20 del SW) = **~593.175 B** di rete SW (map-style ×2, dark, manifest, index.html, favicon, icone 249 KB, notice 102 KB, font 91 KB, OFL, manifest.json, sw.js, workbox; JS/CSS/worker 2,08 MB serviti dall'HTTP cache perché `immutable`). Totale wire 1ª visita ≈ **3,76 MB** (pagina 3,16 MB + SW 0,59 MB). **2ª visita**: 27/27 risposte dal SW, **0 richieste HTTP all'origine** (log accessi) e 0 di rete esterna: tessere, glifi, foto, stile, shell tutto da Cache Storage/HTTP cache.
\** `bytesKnown` nello snapshot 2ª visita è la somma dei `content-length` delle risposte in cache, non traffico di rete.

Osservazioni:
- **Prima visita unthrottled (locale)**: FCP 112–144 ms, LCP = FCP (testo della prima card), mappa pronta in ~0,5–1,0 s, zero errori console, zero richieste fallite. È un baseline da rete locale veloce, **non** rappresentativo di 4G/3G reali.
- **Seconda visita (SW)**: 0 rete, FCP 80–88 ms, mappa 0,35–0,45 s (poll: ~0,5–0,6 s), TTFB 1 ms; 2–3 long task residui (190–270 ms) da React/mappa.
- **Long task**: 390 light 1ª visita 13 task/1.067 ms (max 261 ms) vs 1440 light 2 task/197 ms nella stessa run → sospetto costo di rendering/decode immagini a DPR 2 + varianza host condiviso; da riprovare su dispositivo reale. Rischio INP su telefoni lenti.
- **Foto**: 10 delle 13 miniature 640 px vengono caricate al primo paint (409.160 B) per slot da 62×62 CSS px → **~409 KB sprecati** (vedi §6).

---

## 3. Rete lenta (CDP)

### 3.1 4G — 1,6 Mbps / 150 ms (misurato sul server di audit, raw, prima visita)

| Scenario | TTFB | FCP | DCL / load | Card visibili | Mappa pronta | Long task | Rete pagina | Foto |
| --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| 390×844 | 151 | **8.524** | 8.486 / 8.486 | ~8,5 s | **~13,6–13,7 s** | 8 task, 554 ms, max 122 | 25 risposte; JS 1.434.917 + CSS 112.737 + worker 524.620 + font 69.400 + stile 60.471 + workbox 5.653 + **tessere 543.928** + foto 286.698 | 8 foto, 286.698 B |
| 1440×900 | 151 | **8.528** | 8.489 / 8.489 | ~8,5 s | **~13,6 s** | 4 task, 323 ms, max 130 | 25 risposte; stessi byte (foto 8 = 286.698 B) | 8 foto, 286.698 B |

- Con **raw** (server locale) il 4G è già sopra i target: FCP 8,5 s perché il JS iniziale da 1,43 MB a 200 KB/s costa ~7,2 s + CSS/font/RTT. La mappa arriva ~5 s dopo il primo paint (worker 525 KB + tessere ≥544 KB + foto).
- **3D in 4G**: click → pitch 57 in 0,71–0,76 s; `__fsmLandmarks.ready` (5 modelli) in **0,89–0,99 s**. **Non è una misura valida di rete lenta**: 2,35 MB in <1 s a 200 KB/s è impossibile; i fetch di chunk/GLB passano dal SW e non sono stati throttlati da CDP (vedi §0). Stima realistica se throttlati: **≥12–15 s** (2,35 MB raw) o ~2–3 s con GLB+chunk in brotli (~0,33 MB). Il 3D resta comunque **usabile in modo progressivo**: la mappa inclinata e gli edifici estrusi compaiono in ~0,7 s (pitch 57, 184–276 edifici), i monumenti arrivano dopo; nessun timeout applicativo.
- **Attenzione**: con SW attivo su rete lenta le fetch del SW possono non essere limitate dal throttle della pagina; il dato 4G di FCP (JS iniziale, pre-SW) è solido, mappa/3D sono da rileggere con cautela.

### 3.2 3G veloce — 400 kbps / 300 ms (sonda su 8787, 390×844 light, 1 esecuzione)

| Metrica | Valore |
| --- | ---: |
| TTFB | 301 ms |
| FCP | **33.196 ms** (≈ LCP, `SPAN.card-title` 10.222 px) |
| DCL / load | 33.158 ms / 33.158 ms |
| Card visibili | ~33,2 s (18 card) |
| **Mappa pronta** | **54.502 ms** |
| Long task | 4: 52 ms @33,1 s; 65 ms @41,2 s; 182 ms @54,0 s; 111 ms @54,4 s |
| Rete pagina | 27 risposte: JS 1.434.917 + CSS 112.737 + worker 524.620 + font 69.400 + stile 60.471 + workbox 5.653 + **10 foto 409.160** + **4 tessere 543.928** (glifi ≥0, non esposti) |
| SW | controller attivo a fine misura; nessun errore console |

- **Perché 54,5 s**: FCP 33,2 s = JS 1,43 MB (~28,7 s a 50 KB/s) + CSS + font + RTT; poi worker 525 KB (~10,5 s), tessere ≥544 KB (~10,9 s), foto 409 KB (~8,2 s), stile, precache SW (~593 KB in background) → la mappa arriva ~21 s dopo il primo paint. Foto+tessere+worker = ~1,48 MB ≈ 30 s di banda. Senza compressione il 3G è **inutilizzabile**.
- **Stima con Cloudflare+brotli** (non misurata): JS 326 KB (~6,5 s), worker 125 KB (~2,5 s), CSS 16 KB, stile 7 KB, font 69 KB (~1,4 s), foto 409 KB (~8,2 s), tessere ≥544 KB (~10,9 s), precache ~360 KB (~7,2 s) → **FCP ~8–11 s, mappa ~25–30 s**. Anche con brotli il 3G resta lento: **foto e tessere sono il collo di bottiglia** (≈770 KB wire + 0,36 MB precache), non solo il JS.
- **3G 1440 / dark**: non misurati. **3D su 3G**: non misurato con throttle valido (caveat SW). Stima raw: 2,35 MB ≈ 47 s di sola banda + RTT → i monumenti non compaiono entro tempi utili; gli edifici estrusi sì (~0,7 s dal click). Con brotli su GLB ~0,33 MB ≈ 7 s → fattibile. **Non c'è timeout applicativo** su `Promise.all` di manifest+GLB: se la rete si blocca (non fallisce) il layer monumenti resta in attesa indefinita, senza feedback; la mappa 3D resta usabile. Fallback solo su errore di fetch (vedi §4.3).

---

## 4. 3D: costo di attivazione, cache runtime, heap, frame

Misure unthrottled su server di audit 8798 (stesso `dist/`), 1 esecuzione; SW già attivo al click (atteso 130–212 ms). Tutti i 3D asset sono passati dal SW ed sono finiti in cache runtime.

### 4.1 Attivazione (click `.map-3d-btn` → pitch 57 + `__fsmLandmarks.ready`)

| Scenario | SW pronto | click → pitch 57 | click → ready (5 modelli) | Layer `landmarks-3d` | Edifici estrusi | Asset 3D scaricati |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| 390×844 light | 130 ms | 679 ms | **934 ms** | sì | 184 | 9 file, **2.355.314 B** (3 chunk 745.795 + manifest 5.351 + 5 GLB 1.604.168) |
| 1440×900 light | 212 ms | 671 ms | **847 ms** | sì | 276 | idem |
| 390×844 dark | 185 ms | 671 ms | **928 ms** | sì | 184 | idem |

- Il pitch 57 arriva in ~0,65–0,68 s (easeTo 620 ms + frame); i monumenti sono pronti ~0,15–0,25 s dopo, **su rete locale** (2,35 MB da disco/LAN; non è un tempo di rete reale). Su rete reale il pitch resta ~0,7 s, i monumenti dipendono da 2,35 MB raw / ~0,33 MB se compressi.
- Zero errori console; hook: `ready: true, count: 5, error: null`.

### 4.2 Heap e frame

| Scenario | Heap `perf.memory` prima → dopo | CDP `Runtime.getHeapUsage` prima → dopo | Δ CDP | 2D fermo 2 s | 3D fermo 2 s | 3D in rotazione (easeTo 2 s) |
| --- | ---: | ---: | ---: | --- | --- | --- |
| 390 light | 25,64 → 49,50 MB | 15,25 → 24,83 MB | **+9,58 MB** | render 0, rAF 0 | **render 0, rAF 0** | 9 render, 8 rAF (~4,5 fps) |
| 1440 light | 25,92 → 46,75 MB | 15,36 → 22,50 MB | **+7,14 MB** | 0 / 0 | **0 / 0** | 12 render, 11 rAF (~6 fps) |
| 390 dark | 23,29 → 53,00 MB | 12,99 → 28,26 MB | **+15,27 MB** | 0 / 0 | **0 / 0** | 13 render, 12 rAF (~6,5 fps) |

- **rAF**: a riposo **0 callback in 2 s** sia in 2D sia in 3D → nessun loop di animazione continuo (buono per batteria/CPU); i render sono event-driven. In movimento (rotazione di 2 s) 8–12 rAF / 9–13 render → **~4,5–6,5 fps in headless SwiftShader**: non rappresentativo di una GPU reale (atteso ~60 fps), ma segnala che il custom layer 3D è pesante in software rendering (da verificare su dispositivo reale; 2,35 MB di geometria + 5 modelli con `frustumCulled=false`).
- Heap: +7–15 MB (CDP) / +20–30 MB (`perf.memory`, quantizzato) per chunk Three + GLB parse + scena; **non misurato** dopo lo spegnimento del 3D (i moduli restano in memoria; il renderer viene disposto).

### 4.3 Cache runtime dopo il primo 3D (decodificata in Cache Storage)

| Cache | Voci | Byte decodificati | Contenuto |
| --- | ---: | ---: | --- |
| `workbox-precache` | 22 | 2.671.102 (2.608,5 KiB) | shell + stili + font + icone (3) + notice + manifest.json |
| `fsm-3d-runtime` | 3 | 745.795 (728,32 KiB) | `three.core`, `three.module`, `GLTFLoader` |
| `fsm-landmarks` | 5 | 1.604.168 (1.566,57 KiB) | 5 GLB (Diamanti 996.064; Castello 256.148; Municipale 186.200; Ragione 123.716; Duomo 42.040) |
| `fsm-map-tiles` | 8–14 | 1.128.600–1.410.000 (1.102–1.377 KiB) | 4 tessere vettoriali + 4 glifi + tilejson (decodificati; wire ≥544 KB) |
| `fsm-photos` | 0–1+ | 0–45 KiB (dopo dettaglio: hero 1200 = 46.178 B) | solo le foto richieste **dopo** il controllo SW; le 640 del primo load restano in HTTP cache |

- Totale Cache Storage dopo 3D: **~5,1–5,4 MiB decodificati** (precache + tessere + 3D); ~6,3 MiB con hero e foto. Accettabile, ma su dispositivi con poco storage va tenuto d'occhio.
- **Nota**: le miniature 640 del primo load vengono chieste **prima** che il SW prenda il controllo (SW pronto ~130 ms dopo, ma le img partono col primo render) → non entrano in `fsm-photos`; offline funzionano grazie all'HTTP cache (`max-age=2592000`) e alla CacheFirst che poi le ripesca. Se l'HTTP cache viene saltata/evitta, la lista offline potrebbe non avere le foto finché non le si rivede online.

---

## 5. PWA e offline

### 5.1 Offline con 3D già visto (390×844 light; SW attivo; 3D + dettaglio foto fatti online)

- **Offline reload**: app visibile in **136 ms**, 18 card, `data-map="ready"` in **505 ms**, `tilesLoaded: true`, TTFB 1 ms, DCL 63 ms, load 63 ms, FCP 104 ms; **0 richieste fallite, 0 errori console**; 51 risposte registrate dal tracker (include la fase online; tutte le risposte della fase offline dal SW). `location.hash` → dettaglio: hero `/photos/biblioteca-architettura-1200.webp` `complete: true, naturalWidth: 1200` → **foto hero disponibile offline**.
- **3D offline (già visto)**: click → pitch 656 ms; **ready 774 ms**; `count: 5`, `ready: true`, `error: null`, layer presenti, **184 edifici**, tutti i 9 asset 3D dal SW (2.355.314 B di cache); nessuna rete. Screenshot: `.tmp/perf-audit/shots/offline-3d-390.png`.
- Cache al momento dell'offline: precache 22 / 2.608,5 KiB; `fsm-3d-runtime` 3 / 728,32 KiB; `fsm-landmarks` 5 / 1.566,57 KiB; `fsm-map-tiles` 9–11 / 1.156–1.367 KiB; `fsm-photos` 1 / 45,1 KiB (hero; le 640 via HTTP cache).

### 5.2 Primo 3D offline (mai visto) — fallback

- Dopo reload offline: app 144 ms, mappa pronta 414 ms, 18 card, `data-map="ready"`, 0 errori console.
- Click 3D: pitch 57 in **699 ms**; `__fsmLandmarks` pubblica l'errore in **824 ms**: `"Failed to fetch dynamically imported module: …/assets/three.module-nItwapS_.js"`; `ready: false`, `count: 0`, `layer: false`; **edifici estrusi 182**, pitch 57, zoom 15.2 → **la mappa 3D resta pienamente usabile** (città estrusa, nessun monumento). Falliti: 3 chunk JS + 4 tessere non in cache (attesi, offline); console: 3× `Failed to load resource`.
- **UX**: nessun messaggio visibile che i monumenti non siano disponibili; il toast dice "Vista 3D attiva: ruota con due dita o Ctrl + trascina" e il bottone resta `aria-pressed=true`. L'errore è solo in `__fsmLandmarks.error` (hook di test). Su rete che *fallisce* il fallback è rapido (~0,8 s); su rete che *si blocca* non c'è timeout (resta in caricamento, mappa usabile).

### 5.3 SW update

Test su server statico di audit (in memoria, stessa `dist/` con `sw.js` a revisione `index.html` cambiata; porta 8799):
- `registration.update()` → nuovo SW installato/attivato; **reload automatico** (workbox-window, `autoUpdate`) in **1.044 ms**; richieste durante l'update: `/sw.js` + `/index.html` (solo la voce cambiata); chiave precache aggiornata a `…/index.html?__WB_REVISION__=perf-audit-update-v2`; dopo il reload appbar/controller/card presenti, nessun errore.
- Controllo senza modifiche: `update()` non ricarica; 2 richieste a `/sw.js` (auto-check + update esplicito), ~3,8 KB l'una, `no-cache` → costo trascurabile.
- Nota: il reload automatico può interrompere un'interazione (es. form segnalazione) se un deploy avviene mentre l'utente scrive; è il comportamento di `registerType: "autoUpdate"`; accettabile ma da conoscere.

---

## 6. Voto e segnalazione (API)

Misure su server di audit 8798 (scrive solo su `.tmp/audit-perf`; 8787 in sola lettura). Dettaglio `/#/sede/biblioteca-lettere`, 390×844.

| Profilo | Tab Valutazione (GET `/api/ratings/:id`) | Voto (POST `/api/ratings`) | Segnalazione (POST `/api/reports`) | UI |
| --- | --- | --- | --- | --- |
| unthrottled | **56 ms**, 200 | **47 ms**, 200 | **41 ms**, 200 | "Voto salvato" ✓; "Segnalazione registrata." ✓ |

- **Turnstile**: nel bundle non c'è site key (`VITE_TURNSTILE_SITE_KEY` vuota): nessun widget (`.turnstile-box` assente), nessuna richiesta a `challenges.cloudflare.com`, la segnalazione parte senza token. **L'atteso 400/503 "senza Turnstile" non si verifica sul server locale**: il Node dev non implementa Turnstile → risposta **200** con dispositivo valido. Verificato: POST senza `x-device-id` → **400** `{"error":"Dispositivo non riconosciuto."}` (nessuna scrittura); POST senza token Turnstile ma con device → **200** `{"ok":true,"message":"Segnalazione ricevuta (#2)…"}`. Il **400/503** si applica solo al Worker Cloudflare **con `TURNSTILE_SECRET_KEY` configurata**: token mancante → 400 "Completa la verifica anti-spam…"; `siteverify` non raggiungibile → 503 "Verifica anti-spam non disponibile…" (codice: `functions/_lib/core.ts:408-413`); senza secret (locale) si salta la verifica. Non testato sul Worker in questo audit (nessun deploy).
- **4G/3G API**: non misurato — il runner API ha fallito l'emulazione CDP (parametri rifiutati solo in quel contesto; il payload è valido in una sonda dedicata). Stima: il payload è ~100 B; a 4G/3G il tempo è dominato dall'RTT (150/300 ms) → ~0,3–0,7 s per azione, più il rendering UI; da misurare con un throttle funzionante. Il timeout client è 8 s (`src/lib/api.ts`), quindi su 3G reale (RTT 300 ms + jitter) c'è margine.

---

## 7. Efficienza: opportunità quantificate

| # | Opportunità | Evidenza / stima | Risparmio | Effort |
| --- | --- | --- | --- | --- |
| 1 | **Miniature lista 160 px** (oggi 640 px per slot 62 px) o `srcset` 160/640 | 10 foto 640 = 409.160 B al primo load; 640→160 = 1/16 pixel, ~0,2–0,3× byte | **~300–350 KB** sul primo load; ~6–7 s a 3G raw, ~1,5 s a 4G raw; riduce anche il decode | Basso (script foto + `srcset`/sostituzione `thumb`) |
| 2 | **Precache icone**: `includeManifestIcons:false` o doc allineati | Reale 22 voci / 2.671.102 B; documentato 25/2.365,30 KiB "senza icone" | **−248.963 B** e −3 richieste all'install SW (se si sceglie di escluderle) | Bassissimo (config) o doc |
| 3 | **GLB compressi**: verificare `Content-Encoding: br/gzip` su Cloudflare per `.glb` | GLB 1.604.168 → br 167.465 (−89,6%) / gz 312.186; primo 3D raw 2,36 MB → ~0,33 MB br (chunk 157 KB + GLB 167 KB + manifest) | **~2,0 MB** sul primo 3D; 3G: ~40 s → ~7 s di banda; 4G: ~12 s → ~2 s | Verifica 15 min; se CF non comprime: precompressione o quantizzazione (sotto) |
| 4 | **Quantizzazione/simplificazione GLB** (Diamanti 996 KB, 12.838 tri vs 701–4.568 degli altri) | int16 pos + int8 norm: −837.844 B (−52% raw); Diamanti → ~462 KB; semplificazione Diamanti a ~4k tri: −~2/3 geometria | ~0,8–1,0 MB sul primo 3D raw; ~0,3–0,5 MB se già compresso (dipende dalla #3) | Medio-alto (pipeline Blender) |
| 5 | **`_headers` mancanti**: `/models/*`, `/map-style*.json`, `/fonts/*`, `/og-image.png`, `/favicon*`, `/THIRD_PARTY_NOTICES.txt` | `public/_headers` copre solo `/assets/*` (immutable), `/photos/*`, `/icons/*`, `/index.html`, `/sw.js`, `/manifest`. CF Pages default per il resto (tipicamente rivalidazione); il server locale dà 3600 s | Meno rivalidazioni (GLB 1,6 MB, stili 121 KB, font 91 KB); SW copre dopo l'install | Bassissimo (5 regole) |
| 6 | **Preconnect a `tiles.openfreemap.org`** (`crossorigin`) | Prima richiesta esterna = `/planet` 177 ms da rete locale; su 3G DNS+TLS ≈ 2–3 RTT (0,6–0,9 s) prima della prima tessera; avviene dopo il JS | ~0,15–0,3 s (4G) / ~0,6–0,9 s (3G) sulla mappa pronta | Bassissimo (1 riga in `index.html`) |
| 7 | **Brotli Cloudflare** (compressione automatica) | Shell compressibile: JS+worker+CSS+stili+HTML+workbox 2.201.767 B → br 477.092 B (−78,3%) / gz 577.903; JS 326 KB br; worker 125 KB br | FCP 3G da 33 s a ~8–11 s (stima); 4G da 8,5 s a ~2–2,5 s (stima) | Zero (default CF); verificare |
| 8 | **Tessere+glifi**: 4 tessere 543.928 B + 4 glifi (≥0, decodificati 1.128.600 B con le tessere) | 9 richieste esterne; ~11 s a 3G raw; Noto Sans Regular+Bold+Italic 0-255 + Regular 8192-8447; le etichette app usano solo Regular | Ridurre layer/stili o font non usati: −100–300 KB? (da misurare per URL) | Medio |
| 9 | **Hero 1200 su mobile**: `srcset` 640/1200 | 13 foto 1200 = 1,91 MB; hero dettaglio 45–264 KB; a DPR 1 mobile si può usare 640 | −50% sui dettagli mobile DPR1 | Basso |
| 10 | **Long task mobile**: 13 task/1.067 ms (390 light 1ª) | vs 2 task/197 ms a 1440; DPR 2 + 18 card + foto | Da profilare (React mount, decode immagini); `content-visibility:auto` sulle card non visibili o riduzione foto | Medio |
| 11 | **3D fallback UX**: nessun messaggio se i monumenti non caricano; nessun timeout | offline 1° 3D: errore in 0,82 s, mappa usabile, toast fuorviante | UX, non byte | Basso |
| 12 | **content-visibility / lazy**: 18 card, tutte in DOM; già `loading="lazy"` + `decoding="async"` | 18 card, 2–5 visibili; DOM piccolo; impatto attuale basso | Basso; utile se la lista cresce | Basso |

**Nota su `_headers`** (proposta, non applicata): aggiungere
```
/models/*
  Cache-Control: public, max-age=2592000
/map-style*.json
  Cache-Control: public, max-age=3600
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/og-image.png
  Cache-Control: public, max-age=2592000
/favicon*.png
  Cache-Control: public, max-age=2592000
/THIRD_PARTY_NOTICES.txt
  Cache-Control: public, max-age=604800
```
`immutable` solo per URL con hash (`/assets/*`); per modelli/stili/font non hashé usare max-age lungo ma non immutable (o aggiungere hash/versione). `_headers` non imposta `Content-Encoding`: la compressione è automatica di Cloudflare; verificare con `curl -I -H 'Accept-Encoding: br'` su `/assets/index-*.js`, `/assets/maplibre-gl-worker-*.mjs`, `/models/landmarks/*.glb`, `/map-style.json`.

---

## 8. Baseline ragionevole e priorità

**Baseline proposta** (rete reale, Cloudflare con brotli, DPR 2 mobile 4G ~5–10 Mbps/50–100 ms; 3G ~400 kbps/300 ms):

| Metrica | Target 4G | Target 3G | Misurato oggi (raw, locale) |
| --- | --- | --- | --- |
| FCP | < 1,5 s | < 3 s | 8,5 s (4G); 33,2 s (3G) — **raw**; stima brotli ~2–2,5 s / ~8–11 s |
| LCP (= FCP, testo card) | < 2,5 s | < 4 s | come FCP |
| Mappa pronta | < 3 s | < 10 s | 13,6 s (4G); 54,5 s (3G); stima brotli ~5–6 s / ~25–30 s |
| 3D: pitch 57 | < 1 s | < 1,5 s | 0,67–0,68 s (locale) |
| 3D: 5 monumenti | < 4 s | < 15 s o fallback | 0,85–0,93 s (locale); 4G/3G non validi (caveat SW); stima 4G raw ~12–15 s / br ~2–3 s; 3G raw ~47 s / br ~7 s |
| Voto/segnalazione | < 1 s | < 2 s | 41–56 ms (locale); 4G/3G non misurati |
| Offline: app / mappa / 3D già visto | — | — | 136 ms / 505 ms / 774 ms; 0 errori |
| Console error / richieste fallite (online) | 0 | 0 | 0 |

La build **non è pronta** per un 3G reale senza compressione; con Cloudflare (brotli su JS/worker/GLB) la parte JS scende sotto i target, ma **restano fuori target foto (409 KB) e tessere/glifi (≥544 KB)** sul 3G. Su 4G la build è accettabile con brotli; senza compressione no.

### Priorità

**P0 — nessuno.** Nessun blocco funzionale o di sicurezza prestazionale: 3D lazy con fallback, PWA/offline, SW update, API e voto/segnalazione funzionano; 0 errori console online; 0 richieste fallite.

**P1 — da fare prima/durante il deploy**
1. **Verificare la compressione Cloudflare** su JS, worker, **GLB**, stili, HTML (`curl -I -H 'Accept-Encoding: br'`): è il singolo fattore che decide se il primo 3D costa 2,36 MB o ~0,33 MB e se il 4G/3G è usabile. Se i GLB non vengono compressi: precomprimerli o quantizzare/semplificare Diamanti.
2. **Miniature 160 px per la lista** (oggi 640 px / 62 px): −~300–350 KB sul primo load (la voce più pesante dopo JS), −~6–7 s a 3G raw. Basso effort, alto impatto.
3. **Precache**: decidere icone (escluderle → −249 KB/install, o aggiornare i doc a 2.608,50 KiB/22 voci) e togliere i 3 duplicati dall'array. Allineare QA §2/ARCHITECTURE/README al valore reale.
4. **`_headers`**: aggiungere `/models/*`, `/map-style*.json`, `/fonts/*`, `/og-image.png`, `/favicon*`, notice (max-age lunghi, non immutable per URL non hashé).
5. **3D su rete lenta**: aggiungere un timeout/feedback per i monumenti (es. dopo N s o su errore: "Monumenti 3D non disponibili, la vista 3D resta attiva") e verificare che i chunk/GLB vengano cachati dal SW anche se il 3D è cliccato prima del controllo SW (rischio su 3G: asset non in `fsm-3d-runtime`/`fsm-landmarks` → offline 3D non disponibile). Non misurato: da testare.

**P2 — miglioramenti**
6. Preconnect a `tiles.openfreemap.org` (1 riga; ~0,6–0,9 s a 3G, ~0,15–0,3 s a 4G).
7. Long task mobile (1.067 ms totali, max 261 ms in 1ª visita 390): profilare React mount/decode immagini; valutare thumbs ridotte + `content-visibility`; misurare INP su dispositivo reale (qui headless/SwiftShader + host condiviso).
8. Tessere/glifi: 544 KB wire / 1,13 MB decodificati per 4 tessere + 4 glifi; valutare riduzione dei font/layer dello stile (Noto Sans Bold/Italic/Regular + range 8192) o stile più leggero per il primo paint — impatto 3G ~11 s; effort medio, da misurare per URL.
9. Frame rate 3D in movimento: 9–13 render in 2 s in SwiftShader; verificare su GPU reale (telefono di fascia media) e considerare LOD/semplificazione (Diamanti) e `frustumCulled` mirato.
10. Heap 3D: +7–15 MB (CDP); misure dopo lo spegnimento (moduli Three restano in memoria) e su più cicli 3D on/off.

**P3 — pulizia**
11. Duplicati nel manifest di precache (Workbox li deduplica: nessun costo di banda; cosmetico).
12. `content-visibility`/DOM: 18 card, impatto attuale basso; utile se la lista cresce.
13. MIME `.glb` assente in `server/index.ts` (solo dev): `application/octet-stream`; allineare a `model/gltf-binary` (utile anche per la compressione CF, da verificare).
14. `og-image.png` 397 KB: non caricata dalla pagina, solo social; ok.

### Cosa consiglio al lead
- **Prima del deploy**: eseguire il check `curl -I -H 'Accept-Encoding: br'` su JS/worker/GLB/stili; se i GLB arrivano compressi, il "primo 3D ~2,3 MB" si riduce a ~0,33 MB e il 3D su 4G/3G diventa realistico; se no, è il caso di precomprimerli (o almeno quantizzare Diamanti, 62% dei modelli).
- **Quick win a basso rischio** (mezz'ora): thumbnail 160 px per le card, `preconnect` a openfreemap, `_headers` per modelli/stili/font, sistemare il precache (icone) e allineare i numeri nei doc.
- **Non dichiarare** "precache 25 voci 2.365,30 KiB, icone escluse": la Cache Storage reale ha 22 voci / 2.608,50 KiB con le 3 icone (249 KB). Il valore 2.365,30 è la somma senza icone.
- **Rimandare** la quantizzazione/semplificazione GLB e il profiling long task a dopo il deploy, salvo che il check compressione fallisca.
- **Ripetere** le misure di rete lenta su 8787 con compressione attiva (o con Cloudflare) e con throttle a livello browser/SW per il 3D; i numeri 4G/3G di questo audit sono raw e il 3D sotto throttle non è valido.

---

## Appendice — riproducibilità

- `node scripts/perf-audit.mjs --sections=weights` → solo pesi/precache/GLB/foto (senza browser, ~5 s; verificato).
- `node scripts/perf-audit.mjs --sections=load,throttle,3d,pwa,api --out=.tmp/perf-audit` → matrice completa; con `--throttle-profiles=4G` solo 4G; `--base=http://127.0.0.1:8787` per forzare la base; se 8787 non risponde lo script avvia un server di audit (stesso `server/index.ts`, `dist/`, `DATA_DIR=.tmp/audit-perf`, `ADMIN_TOKEN=auth-audit-token-1234567890`) e lo annota in `meta.baseForLoad`.
- Le sezioni eseguite in questo audit: `weights`, `3d`, `pwa`, `api`, `load`, `throttle --throttle-profiles=4G`. Non eseguite: `throttle` 3G (dato da sonda dedicata su 8787), `brotli` (solo stime), `api` 4G/3G (errore CDP nel runner).
- Il runner ha avuto 4 bug corretti in corsa (handler `requestfailed`, `round` in pagina, timing incrementali vs assoluti, `lcp.startTimeMs`); i dati in questo report sono quelli grezzi di `.tmp/perf-audit/report.json` con i tempi "mappa pronta" ricalcolati come somma dei traguardi (per la run `load`/4G: commit+FCP+card+mappa) e LCP = FCP (entry `SPAN.card-title`). La versione consegnata dello script contiene le correzioni; non è stata rieseguita per intero dopo l'ultima modifica.
- File toccati: `scripts/perf-audit.mjs` (nuovo), `docs/reviews/PERFORMANCE_AUDIT.md` (nuovo). Artefatti runtime in `.tmp/perf-audit/` (report JSON, log, screenshot, DB `.tmp/audit-perf/`). Nessuna modifica a `src/`, `public/`, `functions/`, `tests/`, `vite.config.ts`, `wrangler.toml`, `package.json`, `dist/`, `_headers`.
