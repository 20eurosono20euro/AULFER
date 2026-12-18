# Audit di coerenza documentale — revisione 12 (build 22:11, commit `5ad80ba`)

**Agente:** docs-sync · **Data:** 18/12/2026 · **Ambito:** README, CHECKLIST, docs/{QA,PUBLICATION,ARCHITECTURE,RELEASE_NOTES,DEVELOPMENT_LOG,LANDMARKS_3D,BRAND,EXTERNAL_SERVICES}.md. **Escluso:** `MASTER_REVIEW.md` (gestito dal lead; `git diff` mostra 1 riga modificata dal lead, non da me).

## Metodo e riscontri

- Scansione Python su tutti i file dello scope: numeri/hash vecchi (191/195/187/181, 12/13 file, build 21:50, `2.365,53`, `9,3`/`9,4`, 48/49 pacchetti, 24/25 voci, 7 spec, 100 kB/98 KB), frasi su attribuzione/cerchio «i», link relativi, tabelle, backtick/tilde/guillemet, elisioni senza apostrofo, accenti.
- Riscontri diretti: `dist/` 22:11 (`index-DAwiBQOT.js` 1.434.917 B, `index-nb7mav37.css` 112.737 B, `GLTFLoader` 44.267, `three.core` 370.768, `three.module` 330.760, 5 GLB 1.604.168 B, `models-src` 4.700.676 B); `dist/sw.js` (25 voci precache); `package.json` / `tests/e2e/*.spec.ts` (13 file; `theme` 5 test, `three-d` 6, `attribution` 2, `landmarks3d` 2, `map-colors` 2, `ui` 3); `git log` (17 commit, HEAD `5ad80ba`); `npm run notices:check` → «notice aggiornate: 49 pacchetti, 99 KB»; `src/styles.css` (`.map-credit` 11 px, `.toast` in colonna `bottom: 66px`); `src/components/MapCanvas.tsx` (watchdog `armTileWatchdog(8000)`); `.artifacts/master-restyle/measurements/re11c-check.json` (12 viewport × 2 temi, «Chiude presto»: card 131,3/105,8/113,8; sheetTop 550 a ×844); `.artifacts/restyle/layout.json` (1440: pannello 420, mappa 1020×900); `MASTER_REVIEW.md` §15–§16; `scripts/blender/build_landmarks.py` (12 materiali: `brick`, `brick_light`, `brick_dark`, `roof`, `roof_dark`, …).
- **Non eseguiti** (vietati o non necessari): `npm run build`, suite E2E, `test:worker`, deploy. **Non verificati**: «Moduli trasformati 45» (`ARCHITECTURE.md` §Prestazioni) — non ricavabile senza build; ogni altra cifra corrente è stata confrontata con `dist/`, test, git o artefatti.
- Link relativi: nessun link rotto nei 10 file. Citazioni a file: tutti esistenti.

## Esito

**Nessun P0.** Trovate e corrette 6 contraddizioni correnti di rilievo (P1), 4 sospette da decidere col lead (P2), e ~120 refusi/igiene Markdown (P3). `npm run notices:check` resta **ok** (49 pacchetti, 99 KB). Nessun commit/push.

### P1 — contraddizioni correnti (corrette)

| # | File:riga (prima) | Prima → Dopo |
| --- | --- | --- |
| 1 | `README.md:46` | «9,3/10 alla sesta revisione (build 16:43) … restano aperti i cancelli di pubblicazione» → «**9,5/10** (§15; §16 confermato, build 22:11; 199/199); pubblicazione PRONTA: manca solo l'autorizzazione Cloudflare» |
| 2 | `README.md:42,76,145` | «195 test / 195/195», lista di 10 spec, «La suite contiene 12 file», «7 spec Playwright» → **13 file / 199 test / 199/199**, elenco completo con `ui`, `map-colors`, `landmarks3d`, `attribution` (+`theme`, `three-d`); albero `tests/e2e` a 13 spec |
| 3 | `README.md:171` | «L'attribuzione … compatta a icona «i» sugli schermi piccoli, espandibile al tocco» → riga statica `.map-credit` con 3 link, nessun cerchio «i», toast/colonna/errore |
| 4 | `README.md:45` | «mancano account/credenziali dell'utente» → «repository GitHub pubblico; manca l'account/autorizzazione Cloudflare» |
| 5 | `PUBLICATION.md:180-181` | `TURNSTILE_SECRET_KEY` / `VITE_TURNSTILE_SITE_KEY` «previsto, non ancora implementato» → «implementato …; da impostare in produzione» |
| 6 | `PUBLICATION.md:360-370` (§10) | «Turnstile non implementato», «Licenze incomplete: manca LICENSE e notice», «Nessuna migrazione D1: lo schema non esiste», «Nessuna credenziale», «Privacy da rivedere» → stato reale: Cloudflare unico passo mancante; Turnstile/D1 locale/notice/LICENSE/privacy fatti e verificati; restano conferma utente e verifica post-deploy |
| 7 | `PUBLICATION.md:80` | «G11 (build 21:50: 195/195 …)»; «G2 e G3 … sono in corso» → «G11 build **22:11**: 199/199 + 47/47»; «G3 fatto; **G2 Cloudflare unico cancello in corso**» |
| 8 | `PUBLICATION.md:24,67,69,320-327` | commit «fino a e09deac/rev12»; G1 senza §16; checklist finale con G1/G4/G5/G6–G9/G10/G11 non spuntati → commit fino a **`5ad80ba`**; G1 con §15+§16; caselle aggiornate ([x] per G1,G3,G4,G5,G6–G9,G10 tecnico,G11; [ ] per G2 e G12) |
| 9 | `FERRARA_STUDY_MAP_CHECKLIST.md:120-124` (§H) | «Porting backend **Non fatto**», «Turnstile **Non fatto**», «Notice **Non fatto**», «Cancellazione 180 giorni **Non fatto**» (in contrasto con §G e §K) → **Fatto** (con evidenze: `functions/`, 47/47, `THIRD_PARTY_NOTICES.txt` 49 pacchetti, `prune()`); dominio `*.pages.dev` resta non fatto |
| 10 | `FERRARA_STUDY_MAP_CHECKLIST.md:104-105,147` | §15 e revisione 12 senza §16; `195/195` come unico esito → aggiunto **§16 9,5/10 confermato** (build 22:11, 199/199, 47/47) e percorso §15→§16 |
| 11 | `FERRARA_STUDY_MAP_CHECKLIST.md:44,47,55,62,81,91,96` | «ARCHITECTURE (368 righe)» → 386; «precache 19 voci» → 25; `theme.spec` 4×2 → **5×2**; «22 voci» in QA §3 → **40**; «suite 195/195» in riga fix 320–400 → **199/199**; «toast vs controlli e attribuzione» → «credito dati» |
| 12 | `docs/EXTERNAL_SERVICES.md:63` | «MapLibre GL JS inserisce automaticamente l'attribuzione OSM. Va comunque mantenuto il controllo di attribuzione visibile» → controllo rimosso (rev. 12); credito = riga statica `.map-credit` con 3 link |
| 13 | `docs/EXTERNAL_SERVICES.md:422-441,532` | «l'obbligo di riportare le notice non è oggi assolto», «pagina o file notice ancora assente», «nessun controllo automatico», «Tutte e tre le voci vanno chiuse prima di pubblicare» → notice presenti (49 pacchetti, link Info → Note legali, precache), `notices:check` in CI/preflight; §532 aggiornato |
| 14 | `docs/EXTERNAL_SERVICES.md:598` | `test:worker` «39/39» (e tilde `~…~` al posto dei backtick) → **47/47**, backtick, nota «GitHub pubblico già popolato; manca solo l'autorizzazione Cloudflare» |
| 15 | `docs/BRAND.md:123` | «All'interno della mappa, l'attribuzione MapLibre mantiene 11 px nativi» → «la riga statica di credito `.map-credit` usa 11 px (… nessun cerchio «i» né controllo attribuzione MapLibre)» |
| 16 | `docs/DEVELOPMENT_LOG.md:5` | «Il progetto non è un repository Git (nessuna directory `.git`), quindi non esistono commit da citare» → «Fino al 15/12/2026 non era un repo Git … Dal 18/12 è nel repo pubblico GitHub (commit fino a `5ad80ba`)» |
| 17 | `docs/DEVELOPMENT_LOG.md:324-329` + nuova riga in rev12 | «Pubblicazione: … credenziali GitHub/Cloudflare» → «manca solo l'autorizzazione Cloudflare»; aggiunta riga **CI e §16** (run 8/9 verdi, §16 9,5 confermato, 6,5 min, 47/47) |
| 18 | `docs/ARCHITECTURE.md:295-305` | JS 1.427.921 B / 392.488 gzip; CSS 109.856 B / 18.383; precache 2.365,53 → **`index-DAwiBQOT.js` 1.434.917 / 395.150; `index-nb7mav37.css` 112.737 / 19.218; 2.365,30 KiB** (worker 524.620 invariato) |
| 19 | `docs/ARCHITECTURE.md:347,374` | «attribuzione in basso a destra» → «credito dati»; «watchdog (6,5 s)», «attribuzione dal TileJSON (3 link) con credito…», «159 test E2E» → **8 s** (da `MapCanvas.tsx:134`), riga statica `.map-credit` (3 link, nessun cerchio), **199 test E2E** |
| 20 | `docs/QA.md:19-20,22,25,38` | bundle 1.431 kB/394 kB, CSS 113/19, precache 2.365,53, notice 100 kB, lista 7 file → **1.435 kB/395 kB**, **CSS 113/19** (hash 22:11), **2.365,30**, **99 KB**, **13 file** |
| 21 | `docs/QA.md:139,195,198,218` (e tabella §12.3) | «controllo di attribuzione MapLibre è sostituito…», «attribuzione (500–544)» / «(514–558 × 266–310)» ecc. (coordinate del vecchio cerchio 44×44), «attribuzione MapLibre nascosti» → credito dati: nascosto durante il toast in overlay, nell'avviso in loading/errore; coordinate reali `.map-credit` (568×320: 366–554 × 272–308; 768: 416–754 × 976–1012; 844×390: 480–830 × 357–378; 1440: 1076–1426 × 867–888) e confronto con toast |
| 22 | `docs/QA.md:160,180` | contrasto «info 52», «Info (61 elementi) … 58» → **Info 61** (coerente con §5, §11.3, §14.4, §17 e MASTER §15–§16); nota revisore aggiornata a §15 |
| 23 | `docs/QA.md:192` | «mappa 1010×900» a 1440 → **1020×900** (pannello 420; verificato in `layout.json`; coerente con §12.3) |
| 24 | `docs/QA.md:236,238,303,421,453,469` | §9 senza run §16; riga `test:unit` duplicata; «attribuzione e controlli invariati» nel tema scuro; «98 KB»; «3D e attribuzione»; «build 20:35 … hash `index-Dc6WxrSy.js`» (è la 21:50) → aggiunta run §16 (199/199, 6,5 min); riga duplicata → `typecheck 0 errori`; «credito dati e controlli»; **99 KB**; «credito dati»; **`index-E86WnR4X.js`** per la 20:35 |
| 25 | `docs/QA.md:377,542` | «mancano gli account GitHub/Cloudflare» → «manca l'account Cloudflare; GitHub già pubblico»; «toast 32 px sopra il credito» → «sopra il credito» con gap reali (768: 18 px; 1440: 33 px) |
| 26 | `docs/RELEASE_NOTES.md:26,49,50,68` | frasi sul vecchio cerchio «i»/attribuzione MapLibre 44×44 come se fossero attuali → marcate «all'epoca; dalla revisione 12 è la riga statica `.map-credit` … nessun cerchio» |
| 27 | `docs/RELEASE_NOTES.md:85,109,127,139` | «toast 32 px sopra»; «i test UI restano 195/195»; «servono account/credenziali GitHub e Cloudflare»; «in attesa dei cancelli» → gap reali; **199/199**; «GitHub già pubblico, serve l'account Cloudflare: unico passo mancante»; «§15/§16, 199/199, manca solo l'autorizzazione Cloudflare» |
| 28 | `docs/RELEASE_NOTES.md:15,91` | tessera «#9a3b26 → #7a2c1b» (2 stop) → `#b54c31 → #9a3b26 → #7a2c1b` (come BRAND §2/§4); backtick sbilanciati in Three (`746 KB raw` / `193 KB gzip`) e `+3 KB` |
| 29 | `docs/QA.md:102` | riga vuota che spezzava la tabella §3 tra il n. 33 e il n. 34 → rimossa; aggiunta nota che le righe 8/17/18/27/32 descrivono l'attribuzione dell'epoca (rev. 12, riga 40) |

### P2 — sospette, lasciate di proposito (decisione del lead)

1. **3.412 px vs 3.716 px** (differenza a pixel dei monumenti a 1440). I documenti dicono **3.412** (`LANDMARKS_3D.md:51`, `QA.md` §16, `RELEASE_NOTES.md:92`, `PUBLICATION.md:93`, `CHECKLIST.md:90`, `DEVLOG.md:306`); `MASTER_REVIEW.md` §15 e tutti gli artefatti misurati (`.artifacts/master-restyle/measurements/re11-landmarks.log`, `re11c-check.log`: `onOff 3716`) dicono **3.716**. `landmarks3d.spec.ts` asserisce solo `>= 1600`, non stampa il valore: 3.412 potrebbe venire da una sonda precedente (pre-maschera di rumore) o da un'altra soglia. **Non modificato**: allineare a 3.716 oppure precisare «3.412 (sonda del lead) / 3.716 (revisore §15)».
2. **Esenzione WCAG 2.5.8 per i link del credito** (44 px/24 px): `QA.md:142,225,544,549`, `CHECKLIST.md:68`, `ARCHITECTURE.md:284` dichiarano i link «inline, esenti»; `MASTER_REVIEW.md` §16 **O1** osserva che i link sono separati da «·» e l'esenzione è discutibile (restano 73–164 × 15 px). `QA.md` §17 cita già O1 tra i limiti; `CHECKLIST`/`ARCHITECTURE` no. **Non modificato** (posizione a11y/legale): decidere se mantenere la tesi o aggiungere la nota O1 anche in CHECKLIST/ARCHITECTURE.
3. **`CHECKLIST.md:91` / `QA.md` riga 39**: `sheetTop` «400→506, 412/413→621, 414→602, 430→638» vs `MASTER_REVIEW.md` §15.3 «400/412/413/414/430→550». Non è un errore: sono viewport di altezze diverse (400×800, 412/413×915, 414×896, 430×932 in `layout.json` vs ×844 in `re11c-check.json`). Sarebbe utile dichiarare l'altezza accanto ai valori; **non modificato** per non toccare numeri misurati.
4. **«Moduli trasformati 45»** (`ARCHITECTURE.md:299`): non verificabile senza build; lasciato.

### P3 — refusi e igiene Markdown (corretti)

- **Apostrofi mancanti** (~85): `l'`, `dell'`, `all'`, `nell'`, `sull'`, `dall'`, `c'è`, `d'uso`, `d'acqua`, `l'80%`, `l'11,2 px`, `un'area`, `l'aveva`, `l'evento`, `l'avviso`, `l'ultima`, ecc. in tutti i 10 file (es. `README:37,171`; `BRAND:11,33,81,91,93,103,106,108,116,123,131`; `QA` ~44; `DEVLOG` ~16; `ARCH` 10).
- **Accenti**: `DEVLOG:161` «e stata»→«è stata»; `:172` «piu/visibilita»→«più/visibilità»; `:185` «non piu»; `:186` «la mappa e in errore»→«è», «l'attribuzione … e nascosta»→«è», «il credito … e nell'avviso»→«è»; `:200` «piu i rilievi»; `:202` «piu piccolo e 11 px»→«più … è». `QA:211,262,280` «c è»→«c'è»; `QA:457` «non l aveva»→«non l'aveva».
- **Backtick sbilanciati** (17 righe): `CHECKLIST:87,90`; `QA:103,107,197,405,457,464,531,532`; `PUBLICATION:93`; `DEVLOG:306`; `RELEASE_NOTES:91` — rimossi i backtick spuri (`74k px`, `120 m`, `17 px`, `25 px`, `30 px`, `67°`, `9 KB`, `1,8:1`, `5,5:1`, `+3 KB`, `746 KB raw / 193 KB gzip`).
- **Tilde `~…~` usate come code** (non Markdown): `DEVLOG:243-259` (16), `EXTERNAL:594,595,598` (4), `QA:548` (4) → backtick. Restano solo `~` approssimativi («~20 s», «~91 kB», «~746 KB»).
- **Tabella**: `QA.md` §3 riga vuota che spezzava la tabella (n. 33 / n. 34) → unita; `BRAND.md:68` `\|` è un pipe escapato dentro backtick (corretto, non toccato).
- **Unità/coerenza**: notice 100 kB / 98 KB → **99 KB** in `README:93,96`, `QA:25,421` (come `notices:check`); `DEVLOG:247,257` lasciati storici (98/100 kB all'epoca).
- **`LANDMARKS_3D.md:28`**: «12 tinte» ne elencava 11 → aggiunto «tetto scuro» (`roof_dark` in `build_landmarks.py`).
- **`DEVLOG:306`**: «span `120 m» e backtick; `QA/RELEASE` idem.

### Lasciati di proposito (storico, reso non ambiguo)

- `QA.md` §3 (storia run 1–17): 147/155/159/179/181/187/191/195 restano; riga 16 già «all'epoca; oggi 199/199 su 13 file»; righe difetti 8/17/18/27/32 ora coperte dalla nota esplicita. `DEVLOG` build 17:13–21:50, `RELEASE_NOTES` sezioni revisioni 5–11, `PUBLICATION` §1.1/§4/§1.1 G1: restano storici con data/build; le frasi sul vecchio cerchio sono state marcate «all'epoca».
- `DEVLOG:28` «AdminPage.tsx (22:10)»: orario del 17/12, non refuso (nota già in `DEVLOG:322`).
- `DEVLOG:211` «~20 s (non ~6 s)»: tilde approssimativo, non codice.
- `PUBLICATION:67` e `CHECKLIST:104` mantengono i dati storici di §15 (195/195, 5,9 min) accanto a §16 (199/199, 6,5 min); nessuna contraddizione.
- `DEVLOG:278/293` (build 19:13/20:35 con hash corretti) e `QA:61` (run 16) lasciati storici.

## File toccati

- `README.md`, `FERRARA_STUDY_MAP_CHECKLIST.md`, `docs/QA.md`, `docs/PUBLICATION.md`, `docs/ARCHITECTURE.md`, `docs/RELEASE_NOTES.md`, `docs/DEVELOPMENT_LOG.md`, `docs/LANDMARKS_3D.md`, `docs/BRAND.md`, `docs/EXTERNAL_SERVICES.md`.
- Nuovo: `docs/reviews/DOCS_CONSISTENCY.md` (questo file).
- `MASTER_REVIEW.md`: **non toccato** (la riga modificata nel `git diff` è del lead). `src/`, `tests/`, `functions/`, `public/`, `scripts/`, `package.json`, `vite.config.ts`, `wrangler.toml`: non toccati.
- `git diff --stat` (escluso MASTER_REVIEW): 10 file, ~194 inserzioni / ~193 cancellazioni. `npm run notices:check` → ok. Nessun commit/push.

## Cosa consiglio al lead

1. **3.412 vs 3.716**: decidere in un colpo (una riga in `MASTER_REVIEW` o allineare i 6 documenti a 3.716/«3.412 sonda del lead»). È l'unica contraddizione numerica rimasta tra documenti e revisione indipendente.
2. **O1**: aggiungere in `CHECKLIST.md:68` e `ARCHITECTURE.md:284` la stessa precisazione di `QA.md` §17 («esenzione dichiarata; il revisore §16 O1 la contesta») oppure decidere di applicare `padding`/`min-height` 24 px e chiudere O1.
3. **Commit**: le modifiche sono solo documentali; `notices:check` è verde e nessun file di codice è stato toccato. Se il lead committa, includere `docs/reviews/` (nuova cartella, non tracciata) o aggiungerla a `.gitignore` secondo scelta.
4. **Non verificato**: «Moduli trasformati 45» e i valori di build oltre a quelli già in `dist/`; nessuna build/E2E rilanciata (vietate).
