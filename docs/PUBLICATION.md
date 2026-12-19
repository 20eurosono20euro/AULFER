# Pubblicazione su Cloudflare — procedura operativa

> **Stato: PUBBLICATA — sito online su <https://ferrara-study-map.pages.dev>** (Cloudflare Pages + Pages Functions + D1; redeploy 19/12/2026 16:01, deployment `d584f3b8`; verifica post-deploy `npm run publish:verify`: **28 PASS / 0 FAIL / 0 SKIP**). Storia: primo deploy 19/12 11:31 con 3 FAIL, fix 11:42, build 01:48, redeploy revisione 17 13:40 (`6f250c99`, 6 file), redeploy revisione 18 16:01 (`d584f3b8`,   6 file); fix layout `3051a71` (controlli compatti in orizzontale, 568×320) distribuito con il redeploy 16:01 (deployment `d584f3b8`,   6 file, verifica 28/28, smoke live ok). Questo documento resta la procedura e la storia dei cancelli; il comando unico è `npm run publish` (runbook: [`PUBLISH_RUNBOOK.md`](./PUBLISH_RUNBOOK.md)); `publish:dry` funziona senza autorizzazione. Nessun segreto è scritto in questo file o nel repository.

| Campo | Valore |
| --- | --- |
| Progetto | Ferrara Study Map (`FERRARA_STUDY_MAP/`) |
| Obiettivo del deploy | PWA statica + API minima per voti e segnalazioni |
| Piattaforma prevista | Cloudflare Pages (statico) + Pages Functions/Worker (`/api/*`) + D1 |
| Dominio previsto | sottodominio gratuito `<progetto>.pages.dev` (dominio custom opzionale) |
| Costo atteso | 0 € entro i limiti Free, **senza alcuna garanzia di gratuità perpetua** |
| Documento di riferimento per i limiti | [`EXTERNAL_SERVICES.md`](./EXTERNAL_SERVICES.md) |
| Ultima verifica delle fonti | 2026-12-14; integrazioni 2026-12-15; restyling 2026-12-18; tema scuro e 3D 2026-12-18; monumenti 3D e revisione 12 (credito dati senza cerchio «i») 2026-12-18; hardening pre-pubblicazione (revisione 13) 2026-12-18 |

---

## 0. Come creare gli account (guida rapida per l'utente)

GitHub: **fatto** (repository pubblico dell'utente, push via SSH). Cloudflare: **fatto** (account dell'utente, login OAuth via `npx wrangler login --device`, deploy del 19/12 13:40 e redeploy 16:01; guida in §0.2 e `PUBLISH_RUNBOOK.md`). Sono gratuiti e non richiedono carta di credito per i piani Free usati qui (verifica i limiti aggiornati al momento della creazione: cambiano nel tempo).

### 0.1 GitHub (per il codice) — **fatto**

- **Repository pubblico**: **https://github.com/20eurosono20euro/AULFER** (account `20eurosono20euro`, branch `main`).
- **Stato al 19/12/2026**: il repository è **già popolato** con tutto il progetto: i commit di progetto da `f94e491` a `f1316c6` (`e09deac` revisione 11, `e0933c4` revisione 12, `b709fff`, `7719052` §16, `3677380` test CI, `5ad80ba` CI verde, `f1316c6` revisione 13), `94adfb2` e `63d6f73` (revisione 14), i quattro commit della revisione 15: `72826fc` (redesign), `a9e23b5` (fix 3D: effetti fuori dall updater), `be3e7c3` (suggerimento 3D a 6 s e attese dei test), `87c6f11` (test pixel: attesa fine suggerimento; build 19/12 01:48), i commit di pubblicazione (`1da0cbe` sito online, 404.html vera, verifica 28/28; `e43e80e`, `fd470a4`, `8200d3c`, `5dca5ef` docs), il **commit revisione 17 (`811bbd9`; build di deploy 19/12 13:40)**, i docs revisione 17 (`0d7e0ec`), il **commit revisione 18 (`3051a71`; build di deploy 19/12 14:45)**, i docs revisione 18 (`00a25cf`, `aeee17c`), più il **commit revisione 19 (`cde8222`, HEAD; build di deploy 19/12 16:01)**, il commit iniziale del repo (`2eaf882`), il merge (`dab91e9`, mantiene il `README.md` del progetto) e gli aggiornamenti di documentazione post-push (`095772b`, `9aae90b`). Il push è stato fatto via **SSH** (`git@github.com:20eurosono20euro/AULFER.git`): la chiave SSH presente su questa macchina è autenticata come `20eurosono20euro`, quindi non servono token né password.
- **CI**: run 8 (`7719052`), 9 (`3677380`), 10 (`5ad80ba`) e 11 (`f1316c6`, revisione 13) **verdi**; run 12 (`94adfb2`) e 13 (`63d6f73`, revisione 14) **falliti per il solo test `three-d`** (toast 2,8 s perso su CI lenta); run 14 (`72826fc`, redesign) **fallito** per un side effect React nel toggle 3D (`onThreeDChange`/toast chiamato dentro l updater di `setThreeD`, cioè durante il render: su CI il toast a volte non compariva; 4 test 3D), risolto in `a9e23b5` spostando gli effetti nel click handler; run 15 (`a9e23b5`) **fallito** ancora su 3 test 3D: il suggerimento (2,8 s) su CI lenta non era osservabile da Playwright; in `be3e7c3` il suggerimento 3D resta **6 s** (`showToast(text, 6000)`, avviso monumenti 4,5 s) e i test attendono fino a 15–16 s fotografando toast e riquadri all apparizione; run 16 (`be3e7c3`) **fallito** solo su `landmarks3d`: il suggerimento di 6 s era ancora nel frame 3D su CI lenta e spostava il centroide dei pixel diff (516 px vs soglia 120); in `87c6f11` i test pixel attendono la scomparsa del toast (timeout 16 s) prima di scattare; run 17 (`87c6f11`) **verde**; run 18–21 (docs) **verdi**; run 22 (`1da0cbe`, deploy) **verde**; run 23 (`811bbd9`, revisione 17) **verde**; run 24 (`0d7e0ec`, docs revisione 17) **verde**; run 25 (`4ccec65`) **fallita** per i 2 fail del solo test `responsive` 568×320 (risolti in `3051a71`); run 26 (`3051a71`), 27 (`00a25cf`) e 28 (`aeee17c`) **verdi**; **run 29 (`cde8222`) verde**; run 26 (`3051a71`), 27 (`00a25cf`) e 28 (`aeee17c`) **verdi**; **run 29 (`cde8222`) verde** (verificato su GitHub: run 17–24 `completed/success`, run 25 `completed/failure`; run 26 `completed/success`). `three-d` 12/12, `responsive` 96/96, `attribution` 4/4, `landmarks3d`+`map-colors` 8/8 in locale; suite completa **203/203** (8,3 min) sulla build di test 13:44 senza sitekey; worker 50/50, unit 15/15, tsc 0, `notices:check` verde.
- **CI**: a ogni push su `main` parte `.github/workflows/ci.yml` (GitHub Actions, runner `ubuntu-latest`: `npm ci`, unit, `notices:check`, build, Chromium, `test:worker`, E2E 203). Il primo run è partito con il push `dab91e9`; esito e log su `https://github.com/20eurosono20euro/AULFER/actions`.
- **Per lavorare in locale**: `git clone git@github.com:20eurosono20euro/AULFER.git` (oppure `git pull` nella copia esistente). `node_modules/`, `dist/`, `.tmp/`, `.env*` e i segreti non sono versionati (vedi `.gitignore`): dopo il clone servono `npm ci` e `npm run build`.
- **Cosa mi serve da te**: nulla: GitHub e Cloudflare sono fatti e il sito è online (19/12 13:40). Il percorso completo resta `npm run publish` (runbook: `docs/PUBLISH_RUNBOOK.md`): auth → D1 → migrazioni remote → Pages → widget Turnstile → segreti `ADMIN_TOKEN`/`TURNSTILE_SECRET_KEY` → build con `VITE_TURNSTILE_SITE_KEY` → deploy → `publish:verify`.

### 0.2 Cloudflare (per il sito, l'API e il database)

1. Vai su **https://dash.cloudflare.com/sign-up**, crea l'account (email + password), verifica l'email, attiva la **2FA** (My Profile → Authentication).
2. Nel dashboard, prendi l'**Account ID**: è nella barra laterale di *Workers & Pages* (o nell'URL del dashboard, `dash.cloudflare.com/<account-id>/...`).
3. Crea un **API token** per la CLI/dashboard: **My Profile → API Tokens → Create Token → Create Custom Token**. Permessi consigliati (minimi per questo progetto):
   - *Account → Workers Scripts → Edit* (deploy dei Worker)
   - *Account → Cloudflare Pages → Edit* (se usiamo Pages)
   - *Account → D1 → Edit* (database)
   - *Account → Account Settings → Read* (lettura dell'account)
   - *Zone → Turnstile → Edit* (solo se vuoi che crei io il widget; altrimenti lo crei dal dashboard)
   - *Account resources*: solo il tuo account; scadenza breve (es. 7–30 giorni). Copia il token **una sola volta** e conservalo in un password manager.
4. In alternativa al token: `npx wrangler login` apre il browser, tu autorizzi Cloudflare e la CLI salva la sessione su questa macchina; non passa da chat.
5. **Turnstile** (per proteggere il modulo segnalazioni): dashboard → **Turnstile → Add widget**; nome `Ferrara Study Map`; hostname: `<progetto>.pages.dev` (o `*.pages.dev`, o `workers.dev` a seconda del percorso scelto); modalità *Managed*. Ottieni **Site Key** (pubblica) e **Secret Key** (segreta). Per i test locali esistono le chiavi di test Cloudflare; in produzione la Secret va impostata come segreto del Worker/Pages.
6. **D1** (database voti/segnalazioni): dashboard → **Storage & Databases → D1 → Create**; nome `ferrara-study-map`. Il database può essere creato anche via `wrangler d1 create`. Lo schema e le migrazioni SQL li preparo io (G6–G7); il tuo Account ID e il token servono per crearli e collegarli.

### 0.3 Cosa mi serve, in sintesi

| Dato | Perché | Come condividerlo in sicurezza |
| --- | --- | --- |
| URL del repository GitHub | push del codice e collegamento a Cloudflare | è pubblico (o lo è il nome) |
| Fine-grained token GitHub (facoltativo) | solo se carico io il codice | token limitato al repo, scadenza breve, revocabile |
| Account ID Cloudflare | deploy, D1, Turnstile | non è un segreto, ma non serve pubblicarlo |
| API token Cloudflare con permessi minimi | creare D1/Worker/Turnstile e pubblicare | token a scadenza breve, in un password manager; **non** in chat se evitabile: meglio salvarlo in un file `.env.deploy` locale o in variabile d'ambiente |
| Site Key + Secret Key Turnstile | protezione del modulo segnalazioni | la Secret solo come segreto Cloudflare/`.env.deploy`, mai nel repo |
| Nome del progetto `<progetto>.pages.dev` | sottodominio gratuito | preferenza; se occupato Cloudflare aggiunge caratteri |
| Conferma dei cancelli G5–G10 | notice licenze, D1, Turnstile, rate limit, privacy/retention | le preparo io; serve la tua revisione/approvazione per privacy e contenuti |

> Nota di sicurezza: non incollare password, token completi o codici di recupero in chat. Preferisci token a scadenza breve e revocali appena il deploy è stabile. Nessun segreto va committato: `.gitignore` esclude `.env*`, `.tmp/`, `*.db` e `.artifacts/`; `docs/PUBLICATION.md` non contiene segreti. Il repository verrà scansionato prima del push (G12).

---

## 1. Cosa deve essere vero prima di iniziare

La pubblicazione non è un singolo comando: è una sequenza di cancelli. Ogni voce della tabella è **bloccante** finché non è chiusa.

| # | Cancello | Stato al 2026-12-18 | Cosa serve | Chi lo chiude |
| --- | --- | --- | --- | --- |
| G1 | Approvazione del MASTER alla fase 8 (> 9/10) | **chiuso**: APPROVATO **9,5/10** (`MASTER_REVIEW.md` §15, verifica indipendente finale, build 21:50: 195/195 E2E in due run e 47/47 worker del revisore; percorso 7,8 → 8,8 → 9,1 → 9,2 → 9,3 → 9,4 → **9,5**); §11/§13/§14: 9,3 → 9,4; **§16: 9,5/10 confermato** (build 22:11, 199/199 E2E e 47/47 worker del revisore, `attribution.spec.ts` 2×2) | — | revisore + lead |
| G2 | Account Cloudflare dell'utente + accesso al dashboard | **fatto** (19/12/2026): account `davide7776@gmail.com`, Account ID `1d32d2a9ccddf4439d08cdcac8704055`; autorizzazione via `npx wrangler login --device` (OAuth) | account, 2FA, email verificata, Account ID | utente (fatto) |
| G3 | Account GitHub e repository pubblico (o privato) con i sorgenti | **fatto**: repository pubblico **https://github.com/20eurosono20euro/AULFER**, branch `main`, push via SSH (commit fino a `3051a71`, revisione 18: legenda, riapertura, icona Inquadra + docs `0d7e0ec`; prima `811bbd9` revisione 17), CI attiva (run 8–11 verdi, 12–16 flaky/side-effect 3D risolti, 17–24 verdi, 25 in corso); guida in §0.1 | — | utente (fatto) |
| G4 | File `LICENSE` nella radice (MIT) | **fatto** (15/12/2026) | testo MIT completo; font OFL in `public/fonts/` | sviluppo |
| G5 | Notice delle licenze di terze parti (MapLibre BSD-3-Clause, React/Vite/Workbox MIT) | **fatto** (18/12/2026): `THIRD_PARTY_NOTICES.txt` (49 pacchetti + font + dati + foto), generato da `npm run notices`, servito a `/THIRD_PARTY_NOTICES.txt` e linkato in Info → Note legali | — | sviluppo |
| G6 | Backend portabile su runtime serverless (niente `node:sqlite`, niente filesystem persistente) | **fatto** (18/12/2026): Pages Functions (`functions/api/[[path]].ts` + `functions/_lib/core.ts`) su D1, stesso contratto del server Node; 50/50 verifiche con `npm run test:worker`; header di sicurezza anche su `/api/*` (SEC-07); cache in `_headers` (SEC-06) | — | sviluppo |
| G7 | Schema D1 e migrazioni | **fatto** (18/12/2026): `migrations/0001_init.sql` + `wrangler.toml`; applicata in locale con `npm run db:migrate:local`; `db:migrate:remote` pronta per l'account | — | sviluppo |
| G8 | Turnstile sui form pubblici | **fatto** (18/12/2026): verifica server-side (`siteverify` con `TURNSTILE_SECRET_KEY`) + widget client (`VITE_TURNSTILE_SITE_KEY`, tema auto); provato con chiavi di test Cloudflare (passa / rifiuta / mancante) e build di prova; **SEC-03**: `npm run publish` crea/collega il widget, imposta site key e secret e ricostruisce `dist/` con `VITE_TURNSTILE_SITE_KEY`; `publish:check`/`publish:dry` segnalano se la site key manca nel bundle | — | sviluppo |
| G9 | Rate limiting affidabile su runtime distribuito | **fatto** (18/12/2026): tabella D1 `rate_events` con inserimento condizionale **atomico** (`INSERT … SELECT … WHERE COUNT < max`); 40/ora voti per dispositivo + **60/ora per rete**, 6/ora segnalazioni per IP, **10/15 min su tutte le rotte admin** (SEC-01: stesso bucket `admin:<ipHash>`, reset dopo login valido, `ADMIN_TOKEN` ≥ 24 caratteri); **SEC-04**: quota segnalazioni consumata solo dopo validazione e Turnstile; verificati 50/50 (12 report paralleli → 6+6; 60 voti paralleli → 40+20; 3 nuovi check SEC-01) | — | sviluppo |
| G10 | Privacy e dati personali rivisti per il pubblico | **fatto lato tecnico** (18/12/2026; **SEC-02 chiuso in revisione 13**): Info → Privacy riscritta — Cloudflare (hosting) e Turnstile (anti-spam) ricevono la richiesta e l'**IP in chiaro**; il DB conserva solo hash con sale (IP 24 h per il limite di frequenza, 180 gg nelle segnalazioni); voti anonimi con hash tecnico del dispositivo; cookie tecnico `fsm_admin`; titolare/contatti via issue GitHub; `RatingPanel` allineato («Non chiediamo dati personali: il voto è anonimo… hash temporaneo 24 ore»); retention automatica 180 giorni su segnalazioni/log e 24 h sugli eventi; resta la conferma dell'utente prima del go-live | conferma revisione | MASTER + utente |
| G11 | Build di produzione verde e artefatto `dist/` verificato in locale | **fatto** (build del 2026-12-19 **16:01** di deploy / **16:02** di test: JS `index-CloZo5YL.js` 1.453.776 B (gzip 400.789), `index-D0vw3OQF.css` 125.104 B (gzip 20.970), precache 25 voci / 2.396,21 KiB; test `index-XzbU6g0m.js` 1.453.752 B (gzip 400.767), precache 25 / 2.396,19 KiB; 5 modelli GLB **1.062.784 B / 16.920 tri**, manifest 5.631 B; tsc 0 errori, 15/15 unitari, **203 test E2E (203/203, 14 file) sulla build senza sitekey**, **50/50 verifiche Worker+D1**, 16 viewport; revisione 20: D2/D4/D5 chiusi; `docs/QA.md` §9, §14–§24) | `npm run build`, `npm run preview`, `npm run publish:check`, `npm run publish:verify` | sviluppo |
| G12 | Nessun segreto nel repository (`.env`, token, chiavi) | **da verificare a ogni push** | `.gitignore`, scansione | sviluppo |

Se anche uno solo dei cancelli G1–G10 è aperto, **la pubblicazione non va eseguita**. È preferibile un sito non pubblicato a un sito pubblicato con licenze o dati personali non sistemati. Al 19/12/2026 sono **chiusi** G1 (approvazione MASTER **9,5/10**: §15 e §16; prima 9,3), G3 (GitHub: repo pubblico https://github.com/20eurosono20euro/AULFER, commit fino a `5ad80ba`), G4 (`LICENSE`), G5 (notice), G6 (Pages Functions + D1), G7 (migrazioni), G8 (Turnstile; SEC-03 gestito da `publish`), G9 (rate limit su D1; SEC-01/SEC-04 chiusi) e G11 (build **19/12 16:01/16:02**: 203/203 E2E su 14 file + 50/50 Worker+D1; revisione 18 legenda, riapertura, icona Inquadra); G10 è **fatto lato tecnico** (privacy riscritta, SEC-02 chiuso; resta la conferma dell'utente); **G2 (Cloudflare) è chiuso** (account, login OAuth, deploy 13:40, redeploy 16:01, verifica 28/28). **La pubblicazione È ESEGUITA**: sito online su https://ferrara-study-map.pages.dev (ultimo deployment `d584f3b8`, 19/12 16:01; storia 11:31 con 3 FAIL → 11:42 → 13:40 `6f250c99` → 16:01); G12 va verificato a ogni push.

### 1.1 Cosa è già pronto nel repository (18/12/2026)

- **Backend**: `functions/api/[[path]].ts` (catch-all `/api/*`) + `functions/_lib/core.ts`: stesso contratto del server Node, su D1; Turnstile, rate limit distribuito **atomico** (`rate_events`: 40/ora device + 60/ora rete sui voti, 6/ora per IP sulle segnalazioni, 10/15 min su tutte le rotte admin con reset dopo login valido), retention 180 giorni, contatto cancellato alla moderazione, **nessun IP in chiaro** (solo hash con sale), header di sicurezza anche su `/api/*`. Verifica: `npm run test:worker` → **50/50** (avvia `wrangler pages dev` con D1 locale, chiavi Turnstile di test che passano e che rifiutano).
- **Revisione indipendente §12** (revisore): prodotto APPROVATO 9,3/10; rilievi R1–R3 (IP admin in chiaro, rate limit non atomico, device ID senza tetto per IP) **chiusi** nella revisione 9 e verificati (dump D1 senza IP, 12 report paralleli → 6+6, 60 voti paralleli → 40+20, tetto 60/ora per rete); R5–R10 bassi chiusi o dichiarati (HSTS, notice nel precache, cookie non autenticante, fail-open solo senza secret, doc allineati).
- **Database**: `migrations/0001_init.sql` (5 tabelle + indici) e `wrangler.toml` (binding `DB`, `pages_build_output_dir = "./dist"`); in locale `npm run db:migrate:local`.
- **Turnstile**: verifica server-side in `core.ts`; widget in `src/components/ReportForm.tsx` + `src/lib/turnstile.ts` (compare solo se `VITE_TURNSTILE_SITE_KEY` è impostata; tema auto). Provato con site key/secret di test Cloudflare.
- **Sicurezza e cache**: `public/_headers` (CSP con Turnstile, `X-Frame-Options`, cache asset/foto), `public/_routes.json` (solo `/api/*` alle Functions; statici illimitati), CSP allineata nel server Node.
- **Notice**: `THIRD_PARTY_NOTICES.txt` + copia servita `public/THIRD_PARTY_NOTICES.txt` (49 pacchetti, testi letti da `node_modules`, font OFL, dati OSM/OpenMapTiles/OpenFreeMap, foto Wikimedia), link in Info → Note legali.
- **Comandi pronti**: `npm run test:worker` (50 controlli, incluso il bundle di produzione delle Functions), `npm run dev:worker` (porta 8793, D1 locale in `.tmp/pages-state`), `npm run db:migrate:local`, `npm run db:migrate:remote`, `npm run notices` / `notices:check`, `npm run deploy:preflight` (notice, build, `database_id`, autenticazione; non stampa segreti), `npm run deploy:pages` (preflight + `wrangler pages deploy`), **`npm run publish:check` / `publish:dry` / `publish` / `publish:verify`** (`scripts/cloudflare-publish.mjs`, `scripts/verify-deploy.mjs`; runbook `docs/PUBLISH_RUNBOOK.md`; `publish:dry` ok senza auth, `publish:verify` **28 PASS / 0 FAIL / 0 SKIP** sul sito online e 21 PASS / 7 SKIP in locale), `npm run photos:thumbs`. Variabili in `.env.example`.
- **CI**: `.github/workflows/ci.yml` esegue a ogni push/PR: `npm ci`, unit, `notices:check`, build, installazione Chromium, `test:worker` (Worker+D1 locale) e suite E2E (203 test). Nessun deploy automatico: la pubblicazione resta un azione esplicita dell'utente (`npm run publish`, `docs/PUBLISH_RUNBOOK.md`, oppure Pages Git integration).
- **Credito dati senza cerchio «i» (revisione 12)**: rimosso il controllo attribuzione MapLibre (niente cerchio «i» né popup); riga statica `.map-credit` sempre visibile nella mappa con i 3 link obbligatori (© OpenStreetMap contributors · OpenMapTiles · OpenFreeMap), 11 px, contrasto 9,3:1 chiaro / 10,2:1 scuro; overlay in basso a sinistra sopra il foglio (nascosta 2,8 s durante il toast 3D), colonna in basso a destra; in caricamento/errore il credito è nell'avviso; `attribution.spec.ts` 2×2 = 4, suite 199/199; dettagli in `docs/QA.md` §17.
- **Monumenti 3D (revisione 11)**: 5 monumenti (Castello Estense, Cattedrale di San Giorgio, Palazzo dei Diamanti, Palazzo della Ragione, Palazzo Municipale) modellati con **Blender 4.2.3 LTS** da footprint e altezze OpenStreetMap (`data/landmarks.json`, `scripts/blender/build_landmarks.py`, sorgenti `models-src/*.blend`, GLB in `public/models/landmarks/`) e resi in 3D con Three.js in un custom layer MapLibre (`src/lib/landmarks3d.ts`): solo in 3D, caricamento pigro, fallback sicuro. Verificati a pixel: 3.412–3.716 px di differenza a 1440 e 2.576–2.763 a 390 a seconda di frame/timing (sonda QA/lead vs revisore §15; il test asserisce ≥1.600 / ≥800), Castello 74k px a zoom 17,2; 4 test `landmarks3d.spec.ts`. Dettagli in `docs/LANDMARKS_3D.md` e `docs/QA.md` §16.
- **Mappa e 3D (revisione 10)**: palette colorata in chiaro e scuro (acqua azzurra, parchi verdi, tetti terracotta, strade ambra, POI per categoria, etichette colorate con contrasto ≥ 6,04:1 chiaro / ≥ 9,66:1 scuro), edifici 3D in terracotta con rampa per altezza, altezza `max(7, render_height × 1,4)`, opacità 1, luce/cielo dedicati; verificato a pixel (terracotta 2D 0,07% → 3D 16,7% a 390 chiaro, 44,6% a 390 scuro); stili validati con `validateStyleMin` (0 errori). Dettagli in `docs/QA.md` §15.
- **Revisione 20 (19/12/2026, 16:01): D2/D4/D5 chiusi — modelli 3D sul footprint reale**: Diamanti sul footprint reale a uncino (tetto ad anello, 1.284 bugne su facciate su strada, 6 cantonali, portale est, 82 finestre; `fsm_stone` max 0,6 m, era 37,0; 6.216 tri/461.392 B), Municipale con portale e 6 finestre sul muro reale lato piazza (max 0,4 m; 3.239 tri/181.016 B), tetti di Duomo e Ragione sul footprint (Duomo `fsm_roof` max 0,5 m, era 14,9; Ragione 1,0, era 9,6), portico Ragione sulla catena reale (17 campate, 18 colonne; 2.079 tri/114.936 B), finestre Duomo sui fianchi sul muro reale (770 tri/45.892 B); Castello invariato. Totali: **16.920 tris / 1.062.784 B**, manifest **5.631 B**, sha1 nuovi (duomo `f0fcc377f5b0`, diamanti `51c8f66dc0f8`, ragione `94ac52f5b9b7`, municipale `30b2bb24a33e`). Deploy **16:01**, deployment **`d584f3b8`** (6 file: 4 GLB + manifest + `sw.js`), `publish:verify` **28 PASS / 0 FAIL / 0 SKIP** (`landmarks-glb` 5/5 validi, 1,01 MB; `landmarks-manifest` 5 con sha1); JS/CSS invariati (`index-CloZo5YL.js` 1.453.776 B, `index-D0vw3OQF.css` 125.104 B); precache 25 / 2.396,21 KiB; cache reale ≈2.702.663 B (test; deploy ≈2.702.687 B) = 2.639,3 KiB (non rimisurata; −1 B di manifest). I modelli nuovi arrivano ai client grazie a `?v=sha1` (rev19). live smoke sul deploy 16:01: manifest 5.631 B con sha1 nuovi, GLB `?v=sha1` → duomo 45.892 B (`f0fcc377f5b0`), diamanti 461.392 B (`51c8f66dc0f8`), ragione 114.936 B (`94ac52f5b9b7`), municipale 181.016 B (`30b2bb24a33e`), castello 259.548 B (`8d13d2a437b3`), hook 5, nessun errore; E2E 203/203 (14 file, 8,4 min; nessun file di test modificato); CI: run 29 verde, 30–32 verdi, **run 33 (`ebd79b1`) in corso**; dettagli `docs/QA.md` §24 e `docs/LANDMARKS_3D.md` §10.
- **Revisione 19 (19/12/2026, 15:23): cache-busting dei modelli 3D (`?v=sha1`), manifest fresco, SW/HTTP cache — fix del client con GLB vecchio**: dopo rev17/18 il reclamo 3D persisteva perché i client con cache vecchia usavano il GLB pre-rev17 (URL stabile + 30 gg + manifest `force-cache` precached + `CacheFirst` `fsm-landmarks`). Fix: `sha1` (12 hex) per modello + `cacheBust` nel manifest (5.632 B), GLB `file + "?v=" + sha1`, manifest `cache: "no-store"` + `NetworkFirst` (`fsm-landmarks-manifest`) prima della regola modelli, GLB `CacheFirst` su `fsm-landmarks-v2`, `_headers` `no-cache` su `manifest.json` (live: `public, max-age=2592000, no-cache`), test `landmarks3d.spec.ts` + `verify-deploy.mjs` (28 check). Simulazione cliente stantio: vecchio GLB 256.148 B → nuovo deploy → auto-reload → manifest 5.632 B → GLB `?v=8d13d2a437b3` 259.548 B → `fsm-landmarks-v2`. Deploy 15:23 `5fd054b6` ( 5 file), verifica 28/28, live smoke ok; E2E 203/203 (8,3 min, build test 15:24); dettagli `docs/QA.md` §23 e `docs/LANDMARKS_3D.md` §9.
- **Revisione 18 (19/12/2026, 14:45): legenda della mappa, riapertura nelle sedi chiuse, icona Inquadra + redeploy**: `src/components/LegendDialog.tsx` (nuovo; dialogo `role=dialog`, `aria-modal`, `aria-labelledby`, sfondo attenuato solido senza blur, card `--surface`, radius-lg, shadow-2, scroll interno; 8 righe: 4 stati delle sedi dai colori di `MARKER_PALETTES`, monumenti/POI, parchi e acqua da `MAP_AREA_COLORS` — nuovo export in `src/lib/mapStyle.ts` allineato a `map-style*.json` — posizione, vista 3D; chiusura Esc/X/tocco fuori, focus sul pulsante di chiusura e ritorno al pulsante legenda); 4° controllo `.map-legend-btn` in `MapCanvas` (`aria-label` «Legenda della mappa», `aria-haspopup` «dialog»); «Inquadra tutte le sedi» da testo «FIT» a icona `FitIcon` (`.map-fit-btn`, `aria-label` invariata); controlli mappa = 4 (posizione, 3D, inquadra, legenda): overlay 220×44, colonna 64×200, orizzontale 64×200, nessuna sovrapposizione; in «Aperto adesso» `VenueCard` con `showNextOpen` mostra «Apre lunedì alle 08:00» (`.card-next`, ink-soft, ellissi) al posto della distanza per le sedi chiuse con riapertura prevista, e l'elenco «Chiuse o da verificare» è ordinato per riapertura (`nextOpeningKey` in `src/lib/hours.ts`; senza apertura prevista in fondo); copy empty aggiornato («… in ordine di riapertura.»); nessun test nuovo/rimosso: 203 test invariati, aggiornati `responsive`, `a11y`, `app`; contrasto 85/174/103/68/5, 0 fail; deploy 14:45, deployment `32d49ee7` ( 3 file), verifica **28 PASS / 0 FAIL / 0 SKIP**, smoke live ok; dettagli `docs/QA.md` §22.
- **Revisione 17 (19/12/2026, 13:40): 3D della zona Castello + rifiniture UI + redeploy**: maschera `building-3d` in `src/lib/map3d.ts` (`distance` su 14 poligoni/MultiPolygon di `src/data/monument-masks.json`, generato da `npm run masks`; 45 edifici OSM spenti: Castello 19, Duomo 11, Municipale 10, Ragione 4, Diamanti 1); portale e ponte del Castello ricostruiti sul lato sud-ovest (ponticello OSM way 265042968) e GLB ricostruiti (Castello 4.616 tris/259.548 B; totale 23.748 tris/1.607.568 B); UI: titolo foglio «Dove studiare», 12 px su brand-sub/tab/etichetta 3D (`--fs-12`), empty state con «Azzera ricerca e filtri» (44 px), «Aperto adesso» compatto con 0 sedi, focus ring sul canvas, igiene token/CSS; deploy `6f250c99` 13:40, verifica **28 PASS / 0 FAIL / 0 SKIP**, smoke live ok; E2E 203/203 sulla build senza sitekey (8,4 min); dettagli `docs/QA.md` §21 e `docs/LANDMARKS_3D.md` §8.
- **Redesign UI «Quiet map» (revisione 15, build 19/12 01:48)**: design system v3 (token di colore invariati; superfici solide, 0 blur/0 gradienti decorativi; Inter per tutta la UI, Instrument Serif solo wordmark; 0 uppercase; terracotta solo CTA/barretta tab; pallino+testo; raggi 8/10/14/20/24/999), header 172/153/180/109, strip 378 a 390 (193 a 360×640), filtri 1 riga con «Tutti» sticky, card 108/111/131 con posti filtrati, dettaglio 1 CTA + Orari aperti + 5 sottogruppi (1,87 schermate/99 parole), Info 5 gruppi (1,49 schermate/174 parole; full-page in colonna), Admin a schede sotto 760, POI senza doppio pannello e credito visibile; 203/203 E2E (14 file, 7,3 min), 50/50 worker, 15/15 unit; contrasto 0 fail (85/174/103/68/5; min 4,80/6,32); design review AFTER 8,5/10 prodotto, 8/10 non-sembra-generato, P1 applicati in build 01:48; dettagli `docs/QA.md` §20 e `docs/reviews/`.
- **Hardening pre-pubblicazione (revisione 13, build 19/12 00:03)**: SEC-01 rate limit admin 10/15 min su tutte le rotte + reset dopo login valido + `ADMIN_TOKEN` ≥ 24; SEC-02 privacy riscritta e `RatingPanel`; SEC-04 quota report dopo validazione/Turnstile; SEC-06 cache `_headers`; SEC-07 header di sicurezza su `/api/*`; UX P1 ricerca/filtri; PERF miniature 160 px, preconnect, timeout 20 s GLB + toast; `hardening.spec.ts` 2×2; 203/203 E2E (14 file), 50/50 worker, 15/15 unit; audit in `docs/reviews/`; dettagli in `docs/QA.md` §18.
- **Pubblicazione in un comando**: `npm run publish:check` / `publish:dry` (ok senza auth) / `publish` / `publish:verify` (21 PASS / 7 SKIP in locale); runbook `docs/PUBLISH_RUNBOOK.md`.
- **Cosa resta per il deploy** (10–15 minuti con il tuo account Cloudflare; GitHub è già fatto): autorizzare Cloudflare (`npx wrangler login` o `npx wrangler login --device`, oppure token in `/.config/fsm/cloudflare-token`), creare D1 (`wrangler d1 create ferrara-study-map` → `database_id` in `wrangler.toml`), applicare `npm run db:migrate:remote`, creare/collegare il progetto Pages e il widget Turnstile, impostare `ADMIN_TOKEN`, `TURNSTILE_SECRET_KEY` e `VITE_TURNSTILE_SITE_KEY`, eseguire `npm run deploy:preflight` e `npm run deploy:pages`, poi le verifiche §6.

---

## 2. Architettura prevista del deploy

```
utente ──► https://<progetto>.pages.dev
             │
             ├─ asset statici (dist/): HTML, JS, CSS, icone, service worker
             │     └─ nessuna funzione: richieste gratuite e illimitate
             │
             └─ /api/*  ──► Pages Function / Worker
                              ├─ POST /api/ratings      ──► D1
                              ├─ POST /api/reports      ──► D1 (+ Turnstile)
                              ├─ GET  /api/health       ──► risposta statica
                              └─ POST /api/admin/*      ──► D1 + ADMIN_TOKEN
```

La PWA è **static-first**: senza API la mappa resta consultabile. Questo è deliberato e va mantenuto anche in produzione: se la quota o il servizio delle funzioni si rompe, la consultazione non deve rompersi.

### 2.1 Pages o Workers?

La documentazione Cloudflare per i nuovi progetti suggerisce Workers (“For new static sites and full-stack applications, start with Cloudflare Workers”, §2.5 di `EXTERNAL_SERVICES.md`). Pages resta perfettamente adatto a un sito statico con poche funzioni e ha un flusso Git-integration molto semplice. Due percorsi possibili:

| | Percorso A — Pages (consigliato per semplicità) | Percorso B — Workers con asset statici |
| --- | --- | --- |
| Statico | `dist/` su Pages | asset binding del Worker |
| API | Pages Functions | Worker `fetch` |
| Build | build automatica da Git (500/mese) | build locale o CI, poi `wrangler deploy` |
| Cron | **non disponibile** su Pages | 5 Cron Trigger/account sul piano Free |
| Limite file | 20.000 file/progetto | 20.000 file/versione |
| Quando sceglierlo | si vuole il percorso più breve e non serve cron | servono cron, più controllo, o si vuole seguire la raccomandazione attuale |

La procedura seguente descrive il **percorso A**. Il percorso B riusa gli stessi passi per dominio, segreti, D1 e verifiche.

---

## 3. Procedura passo per passo (Pages)

### Fase A — Credenziali e accessi (solo utente)

1. Creare o usare un account **Cloudflare** (email verificata, 2FA attiva). L'account è la titolarità del progetto: non va condiviso con terzi.
2. Creare o usare un account **GitHub** e un repository con il codice. Se il repository è pubblico, chiunque può leggerlo: va verificato che non contenga dati personali, `data/app/app.db`, `.env`, token o screenshot con dati di terzi.
3. Autenticare `wrangler` in locale, se si usa la CLI: il login apre il browser e salva le credenziali nella macchina dell'utente, **non nel repository**.

> Nota: nessuna di queste azioni è stata eseguita. Non esistono credenziali condivise, né token in questo documento.

### Fase B — Preparazione del repository

1. Aggiungere il file `LICENSE` (MIT) alla radice.
2. Aggiungere le notice di terze parti (G5).
3. Verificare `.gitignore`: `node_modules/`, `dist/`, `data/`, `.env*`, `.artifacts/`, `test-results/`, `*.db`, `*.db-wal`, `*.db-shm` non devono essere versionati.
4. Fissare la versione di Node: il progetto richiede **Node ≥ 22** (`engines.node` in `package.json`). In Cloudflare si imposta la variabile di build `NODE_VERSION=22` (il valore esatto va verificato nel dashboard al momento).
5. Verificare che `npm ci` e `npm run build` siano verdi su una macchina pulita.
6. Confermare che `package-lock.json` sia versionato: il deploy deve essere riproducibile.

### Fase C — Creazione del progetto Pages

1. Dashboard Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Autorizzare Cloudflare sul repository scelto. Concedere l'accesso al **solo** repository necessario, non a tutti.
3. Compilare i campi di build:

| Campo | Valore |
| --- | --- |
| Production branch | `main` |
| Framework preset | `Vite` (se disponibile) oppure `None` |
| Build command | `npm run build` (esegue `tsc --noEmit && vite build`) |
| Build output directory | `dist` |
| Root directory | `/` (la radice del repo) |
| Variabili di build | `NODE_VERSION=22` |

4. Primo deploy: al termine viene mostrato l'URL `<progetto>.pages.dev` (se il nome è occupato Cloudflare aggiunge caratteri casuali). L'URL **non è scelto in anticipo** e non è un dominio acquistato: è un sottodominio gratuito (§6 di `EXTERNAL_SERVICES.md`).

Limiti che riguardano questa fase (piano Free, verificati il 2026-12-14): 500 build/mese, 1 build concorrente, timeout di build 20 minuti. Un build del progetto dura pochi secondi in locale; il dato di durata su Cloudflare **non è stato misurato**.

### Fase D — Variabili d'ambiente, segreti e ciò che NON va impostato

| Variabile | Dove | Valore | Note |
| --- | --- | --- | --- |
| `NODE_VERSION` | build | `22` | solo fase di build |
| `ADMIN_TOKEN` | runtime Functions/Worker | segreto di almeno 16 caratteri | **mai** in chiaro nel repo; se assente o < 16 caratteri la moderazione risponde 503 |
| `STATIC_DIR` | solo server Node locale | `dist` | su Pages non serve: gli asset li serve la piattaforma |
| `PORT` | solo server Node locale | `8787` | irrilevante su Pages |
| `DATA_DIR` / `DB_PATH` | **solo locale** | `data/app`, `data/app/app.db` | **non funzionano** su Pages: il filesystem non è persistente; in produzione la persistenza è D1 |
| `TURNSTILE_SECRET_KEY` | runtime Functions | segreto | implementato (`siteverify` in `core.ts`); da impostare in produzione |
| `VITE_TURNSTILE_SITE_KEY` | build (pubblico) | chiave pubblica del widget | implementato (widget in `ReportForm`); da impostare in produzione |

Regole: i segreti si impostano nel dashboard (**Settings → Variables and Secrets**, tipo *Secret*), non in `wrangler.toml` versionato e non in `.env` committato. `ADMIN_TOKEN` va generato con un CSPRNG (es. `openssl rand -hex 32`), conservato in un password manager e ruotato se esposto. La chiave pubblica di Turnstile è pubblica per definizione; quella segreta no.

### Fase E — D1: database e schema

Il backend locale usa `node:sqlite` su `data/app/app.db` (`server/db.ts`), con tabelle `impostazioni`, `valutazioni`, `segnalazioni`, `registro_admin` e indice `idx_segnalazioni_stato`. In produzione lo stesso modello va su **D1**.

1. Creare il database D1 dal dashboard (Workers & Pages → D1) o con `wrangler d1 create <nome>`.
2. Le migrazioni esistono: `migrations/0001_init.sql` (tabelle `impostazioni`, `valutazioni`, `segnalazioni`, `registro_admin`, `rate_events`). In locale: `npm run db:migrate:local`; in remoto, dopo aver creato il DB e incollato il `database_id` in `wrangler.toml`: `npm run db:migrate:remote` (`wrangler d1 migrations apply ferrara-study-map --remote`).
3. Nello schema D1 **non** usare `PRAGMA journal_mode` e `PRAGMA foreign_keys` come in locale: in D1 non si eseguono allo stesso modo (`docs/DATABASE.md`, riga 455).
4. Applicare le migrazioni all'ambiente remoto e verificare le tabelle.
5. Collegare il database al progetto Pages come **binding D1** (dashboard o configurazione Wrangler). La documentazione Pages conferma il supporto ai binding D1 e che Pages Functions supportano solo un sottoinsieme dei binding Workers; la sintassi esatta del file di configurazione va verificata al momento, perché non è stata reperita in forma testuale.
6. Definire le migrazioni anche per i **preview deployment**, se si vuole testare l'API prima della produzione.

Limiti D1 Free (2026-12-14): 10 database, 500 MB per database, 5 GB totali, 5 milioni di righe lette/giorno, 100.000 righe scritte/giorno, Time Travel 7 giorni. Per un progetto di quartiere sono ampi, ma **non sono una garanzia**: vanno monitorati.

### Fase F — Portare l'API su Pages Functions / Worker

**Fatta (18/12/2026)**: `functions/api/[[path]].ts` + `functions/_lib/core.ts` implementano lo stesso contratto su D1, senza `node:http`, `node:fs` o `node:sqlite`. Il server locale (`server/index.ts`) resta per sviluppo e test E2E; la tabella seguente documenta la corrispondenza.

| Funzione locale | Traduzione serverless | Note |
| --- | --- | --- |
| `node:http` server + routing | Pages Function/Worker `fetch` | riscrivere il routing, non il contratto API |
| `node:sqlite` | binding D1 | query SQL riutilizzabili, driver diverso |
| `node:fs` per `dist/` | asset della piattaforma | non serve leggerli dal Worker |
| `x-forwarded-for` per l'IP | `CF-Connecting-IP` in produzione; in locale (`wrangler pages dev`) si usa `x-forwarded-for` per simulare IP diversi nei test | implementato in `clientIp()` |
| rate limit con `Map` in memoria | tabella D1 `rate_events` (finestra scorrevole) | implementato e verificato: voti 40/ora per dispositivo, segnalazioni 6/ora per IP, admin 10/15 min |
| cookie `fsm_admin` | invariato | HttpOnly, Secure, SameSite; verificare il comportamento su HTTPS |
| body massimo 8 KiB | invariato | rifiutare i body più grandi |

Contratto API da preservare (documentato in `docs/ARCHITECTURE.md`):

| Metodo e percorso | Comportamento |
| --- | --- |
| `GET /api/health` | stato del servizio |
| `GET /api/ratings/:venueId` | riepilogo voti, 404 se il locale non esiste |
| `POST /api/ratings` | voto 0–10 arrotondato a 0,5, richiede `x-device-id`, 40/ora per dispositivo |
| `POST /api/reports` | segnalazione 10–1200 caratteri, 6/ora per IP, 429 oltre |
| `POST /api/admin/session` | login moderazione, 503 se `ADMIN_TOKEN` assente, 10 tentativi/15 min |
| `GET /api/admin/reports` | elenco segnalazioni (richiede sessione admin) |
| altro `/api/*` | 404 `{“error”: “Endpoint non trovato.”}` |

Errori: sempre JSON `{“error”: “messaggio in italiano”}`, senza stack trace o dettagli interni. Le segnalazioni non modificano mai i dati ufficiali: restano in moderazione.

Turnstile è **implementato**: il widget in `ReportForm` invia `turnstileToken` nel corpo del `POST /api/reports`; il Worker chiama `siteverify` con `TURNSTILE_SECRET_KEY` e rifiuta i token mancanti (400), non validi (400) o il servizio non raggiungibile (503). Se `TURNSTILE_SECRET_KEY` non è impostata (sviluppo locale) la verifica è saltata; in produzione va impostata. Non basta nascondere il form lato client.

### Fase G — Primo deploy e verifiche

1. Deploy del branch `main`; attendere la fine del build.
2. Aprire l'URL `*.pages.dev` e percorrere la checklist della sezione 6.
3. Se qualcosa non funziona: **non** correggere in produzione. Rollback (sezione 7) e nuovo deploy.

### Fase H — Dominio (opzionale)

Il sottodominio `pages.dev` è sufficiente. Un dominio custom è opzionale (fino a 100 domini per progetto): richiede un dominio proprio, un record CNAME verso `<progetto>.pages.dev`, e non è necessario che il dominio sia su Cloudflare. Nessun dominio è stato acquistato o configurato.

### Fase I — Aggiornamenti successivi

Ogni push sul branch di produzione avvia una build (500/mese, 1 concorrente). I deployment vecchi vengono conservati 30 giorni e comunque i 100 più recenti (più quello di produzione corrente). Se una build fallisce, va verificato che la produzione sia rimasta la precedente: non darlo per scontato senza averlo visto.

---

## 4. Cosa non è possibile su Pages Free (e come si aggira)

| Esigenza | Pages Free | Alternativa |
| --- | --- | --- |
| Filesystem persistente (`data/app/app.db`) | **no**: nessun disco persistente; su Workers `/tmp` è per-richiesta e non persistente | D1 (dati relazionali), KV (chiave-valore), R2 (oggetti) |
| `node:sqlite` | **no** sul runtime | D1; `node:sqlite` resta per lo sviluppo locale |
| Cron / job schedulati | **no** su Pages | Workers Cron Triggers: 5 per account sul piano Free |
| Code e messaggistica | **da verificare** | il piano Free di Workers include solo un sottoinsieme di servizi; verificare prima di progettare |
| Processo lungo o stato in memoria | **no** | richieste brevi e stato su storage condiviso |
| Rate limit in memoria | **inaffidabile** | D1/KV/Durable Objects o limite per IP a monte |
| WebSocket | **da verificare** | non necessario per questo progetto |
| SSH o comandi sul server | **no** | non serve: sito statico |

Nota importante: la quota delle **Functions** è la stessa dei Workers: 100.000 richieste/giorno sul piano Free, con CPU 10 ms per invocazione. Le richieste agli **asset statici** sono gratuite e illimitate. Per questo la mappa e i contenuti devono restare statici.

---

## 5. Costi: cosa aspettarsi e cosa non promettere

**Atteso: 0 €** entro i limiti Free documentati in `EXTERNAL_SERVICES.md`.

- Non esiste una promessa di gratuità perpetua: Cloudflare può terminare i Free Services a sua discrezione e cambiare i prezzi con almeno 30 giorni di preavviso (clausole 2.6 e 4.2 dei Terms).
- Non esiste SLA sul piano gratuito: nessuna garanzia di uptime.
- Il superamento della quota Workers produce errori (Error 1027) e le richieste API falliscono; gli asset statici continuano a essere serviti.
- D1 oltre i limiti giornalieri rifiuta le query; oltre lo storage i dati vanno rimossi o si passa al piano a pagamento.
- I limiti citati sono quelli pubblicati al 2026-12-14: vanno riverificati prima di ogni pubblicazione.

Da configurare prima del go-live: un promemoria/controllo periodico delle quote (sezione 9 di `EXTERNAL_SERVICES.md`) e un export periodico del database. Gli avvisi di spesa di Cloudflare non sono stati verificati in questa sede: **da verificare** nel dashboard.

---

## 6. Verifiche post-deploy (da eseguire dopo la pubblicazione)

Ogni voce va provata sull'URL pubblico, da rete mobile e desktop, con cache svuotata. Il risultato va annotato con data. I controlli sono verificabili anche con `npm run publish:verify https://<progetto>.pages.dev` (tabella PASS/FAIL/SKIP/WARN; in locale: 21 PASS / 7 SKIP, con i 7 SKIP attesi senza dominio pubblico).

**Statico e PWA**
1. La home carica e la mappa mostra i tile; nessun errore di licenza/attribuzione.
2. Le 18 sale studio sono raggiungibili; i filtri funzionano; i link profondi (`/#/aperto`) aprono la vista corretta (fallback SPA).
3. Manifest e icone corretti; installazione PWA disponibile; service worker attivo; `start_url` con `?fonte=pwa`.
4. Prova offline: dopo una prima visita, la shell e i contenuti in cache si aprono senza rete; le foto non bloccano l'avvio.
5. Cache: dopo un deploy, la nuova versione viene servita (autoUpdate) senza restare bloccati sulla vecchia.
6. Header: `Content-Type` corretti; nessun `no-store` sugli asset statici; HTTPS valido.

**API e dati**
7. `GET /api/health` risponde 200 con JSON.
8. Un voto valido viene registrato e il riepilogo lo riflette; un voto senza `x-device-id` viene rifiutato; oltre 40/ora scatta 429.
9. Una segnalazione valida entra in moderazione; oltre 6/ora per IP scatta 429; testo troppo corto/lungo rifiutato.
10. `/api/admin/reports` senza sessione è negato; con `ADMIN_TOKEN` corretto la sessione funziona; con token errato è negata.
11. Nessun dato personale nelle risposte; i log non contengono IP in chiaro né token.
12. Persistenza: i dati sopravvivono a un nuovo deployment e a un riavvio dell'istanza.

**Anti-abuso e sicurezza**
13. Turnstile (se attivo): submit senza token rifiutato; token valido accettato una sola volta.
14. Body > 8 KiB rifiutato; metodi non previsti rispondono 405/404 coerenti.
15. Nessun segreto nel bundle pubblico (ricerca di `ADMIN_TOKEN`, chiavi, token).
16. `ADMIN_TOKEN` non appare in URL, log o messaggi di errore.

**Contenuti e legale**
17. Credito dati OpenFreeMap/OSM visibile (riga statica `.map-credit`, 3 link, nessun cerchio «i»); notice di terze parti raggiungibili da Info → Note legali.
18. Crediti fotografici con autore, licenza e indicazione di modifica; nessuna foto usata con licenza incompatibile.
19. Pagina privacy aggiornata (se pubblicata), con contatti e trattamento dei dati (voti anonimi, segnalazioni, log).
20. Nessun dato reale di persone terze (nomi, contatti) pubblicato senza consenso.

---

## 7. Rollback

1. **Statico**: dashboard Pages → progetto → **Deployments** → scegliere un deployment precedente → **Rollback to this deployment**. La retention copre 30 giorni e i 100 deployment più recenti; oltre, il deployment non è più disponibile.
2. **D1**: prima di ogni migrazione eseguire un export (`wrangler d1 export`) e conservarlo. In caso di errore, Time Travel consente il ripristino entro 7 giorni (piano Free), con un massimo di 10 ripristini ogni 10 minuti per database.
3. **Segreti**: se un token viene esposto, ruotarlo nel dashboard e ridistribuire; ruotare `ADMIN_TOKEN` invalida le sessioni admin.
4. **Configurazione**: un rollback dello statico non ripristina lo schema D1: le due cose vanno coordinate.

---

## 8. Checklist finale pre-pubblicazione (firma)

- [x] G1 approvazione MASTER ≥ 9/10 registrata (§15 e §16: **9,5/10**).
- [x] G3 repository GitHub pubblico e popolato (**https://github.com/20eurosono20euro/AULFER**, branch `main`, commit fino a `87c6f11` (revisione 15), CI attiva: run 8–11 verdi; run 12–16: flaky/side-effect del 3D risolti; run 17 (`87c6f11`) verde). [ ] G2 account Cloudflare e autorizzazione (`npx wrangler login` / token): **unico cancello aperto**.
- [x] G4 `LICENSE` MIT presente nella radice.
- [x] G5 notice di terze parti pubblicate e linkate.
- [x] G6–G9 backend portato su Functions/Worker + D1, Turnstile e rate limit affidabili.
- [x] G10 privacy e dati personali rivisti (lato tecnico; resta la conferma dell'utente).
- [x] G11 build verde e `dist/` verificato in locale (build 19/12 16:01/16:02: 203/203 E2E su 14 file, 50/50 Worker+D1, revisione 18 legenda + riapertura + icona Inquadra).
- [ ] G12 nessun segreto o dato personale nel repository (verifica a ogni push).
- [ ] Migrazioni D1 applicate e backup eseguito.
- [ ] Checklist della sezione 6 eseguita sull'URL pubblico, con esito annotato.
- [ ] Rollback provato almeno una volta (statico e D1).
- [x] `npm run publish:check` e `npm run publish:dry` eseguiti senza errori (ok senza auth).
- [ ] `npm run publish:verify https://<progetto>.pages.dev` senza FAIL (in locale: 21 PASS / 7 SKIP).
- [ ] Limiti Free riverificati alla data del go-live.

Solo quando tutte le caselle sono spuntate la pubblicazione può essere eseguita. **Questo documento non autorizza nulla: l'autorizzazione è del MASTER.**

---

## 9. Comandi di riferimento (locale)

```bash
# verifica locale
npm ci
npm run typecheck
npm run test
npm run build
npm run preview          # http://localhost:4173
npm run serve            # server Node locale, porta 8787, serve dist/

# solo quando si pubblica davvero (richiede login Cloudflare dell'utente)
npx wrangler login
npx wrangler d1 create <nome-db>
npx wrangler d1 migrations apply <nome-db> --remote
npx wrangler pages deploy dist --project-name <progetto>
npx wrangler d1 export <nome-db> --remote --output backup.sql
```

Avvertenza: i comandi `wrangler` di deploy e le loro opzioni non sono stati eseguiti né verificati in questa fase. Prima dell'uso vanno controllati con `npx wrangler --help` e con la documentazione corrente: le interfacce CLI cambiano. Il deploy da dashboard (Fase C) non richiede la CLI.

---

## 10. Cosa non è stato fatto e rischi residui

1. **Pubblicazione eseguita** il 19/12/2026: sito online su https://ferrara-study-map.pages.dev (ultimo deployment `d584f3b8`, 16:01; verifica 28/28; storia 11:31 con 3 FAIL → 11:42 → 13:40 `6f250c99` → 16:01). Restano da verificare nel tempo: quote Free, backup D1, 404/soft-404, compressione GLB.
2. **Nessuna credenziale Cloudflare**: nessun account, token o database Cloudflare è stato creato o usato; l'account GitHub è già attivo.
3. **Nessun test su Cloudflare**: il comportamento del runtime (header IP, cookie, limiti reali, tempi di build) non è stato misurato. Le stime e i limiti citati provengono solo dalla documentazione ufficiale.
4. **Turnstile in produzione**: widget e chiavi reali configurati nel deploy; il modulo segnalazioni richiede Turnstile sul dominio pubblico (verificato in smoke live; l'E2E locale va eseguita sulla build **senza** sitekey: con la sitekey il widget non si carica su localhost e il test del modulo fallisce — comportamento atteso). Restano da verificare nel tempo i limiti Free e il comportamento su rete reale.
5. **Nessuna migrazione D1 remota**: lo schema esiste (`migrations/0001_init.sql`) ed è applicato in locale con `npm run db:migrate:local`; il database di produzione non esiste ancora.
6. **Nessun load test**: il carico atteso non è quantificato; il progetto non è mai stato testato sotto traffico.
7. **Licenze complete in repository, da verificare dopo il deploy**: `LICENSE` MIT, `THIRD_PARTY_NOTICES.txt` (49 pacchetti) e crediti foto sono presenti; resta la verifica del link in Info → Note legali sull'URL pubblico.
8. **Privacy da confermare**: testo aggiornato e retention/anti-spam implementati (G10 lato tecnico); resta la conferma dell'utente su privacy e base giuridica prima del go-live.
9. **Nessuna garanzia di gratuità o disponibilità**: vedi §7 e “Cosa NON possiamo promettere all'utente” in `EXTERNAL_SERVICES.md`.
10. **Esito design review «Quiet map»** (`docs/reviews/DESIGN_REVIEW_AFTER.md`): **8,5/10 prodotto, 8/10 «non-sembra-generato»**, APPROVATO per la pubblicazione; i 3 P1 e il P2 #4 sono applicati in build 01:48; in revisione 17 anche P2 #5 (igiene token/CSS, 12 px su brand-sub/tab/3D, «Aperto adesso» compatto con 0 sedi, focus ring canvas, «Dove studiare»); in revisione 18 legenda della mappa (colori/simboli spiegati) e riapertura nelle sedi chiuse (Apre … + ordine per riapertura); restano P3 opzionali (animazioni residue, POI in orizzontale sotto i controlli, prima scheda chiusa solo in parte con 0 sedi, «Aperto adesso» senza prossima apertura per orari da verificare, contrasto banner loading/errore non scansionato) — non bloccanti.
11. **P1/P2 aperti dagli audit indipendenti** (`docs/reviews/README.md`): monumenti 3D — P1 maschera `building-3d` sui 5 monumenti e Diamanti sul footprint reale, P2 ancoraggi portale/ponte Castello e portale/finestre Municipale, tetti su OBB Duomo/Ragione (precisione 6,5/10); UX — P2 mappa non protagonista su telefoni bassi, tap area link credito 15 px (O1 accettato: esente inline, miglioramento opzionale), empty «Aperto» tagliato dopo le 22:00, scoperta monumenti 3D, focus canvas; sicurezza — P3 SEC-05/08/09/10/11/12/13/14/15/16/17 documentati; performance — P1 compressione GLB da verificare post-deploy; 404.html/soft-404 Cloudflare da verificare post-deploy. Nessuno blocca il deploy.

---

## 11. Fonti consultate

- Limiti Pages: <https://developers.cloudflare.com/pages/platform/limits/> (consultato il 2026-12-14).
- Prezzi e quota Functions: <https://developers.cloudflare.com/pages/functions/pricing/> (2026-12-14).
- Configurazione build: <https://developers.cloudflare.com/pages/configuration/build-configuration/> (2026-12-15).
- Binding D1 nelle Functions: <https://developers.cloudflare.com/pages/functions/bindings/> (2026-12-15).
- Limiti Workers: <https://developers.cloudflare.com/workers/platform/limits/> (2026-12-14).
- Limiti e prezzi D1: <https://developers.cloudflare.com/d1/platform/limits/> e <https://developers.cloudflare.com/d1/platform/pricing/> (2026-12-14).
- Migrazioni D1: <https://developers.cloudflare.com/d1/reference/migrations/> (2026-12-15).
- Turnstile: <https://developers.cloudflare.com/turnstile/plans/> (2026-12-14).
- Filesystem su Workers: <https://developers.cloudflare.com/workers/runtime-apis/nodejs/fs/> (2026-12-14).
- Termini Cloudflare: <https://www.cloudflare.com/terms/> (2026-12-14).

Per l'analisi completa di ogni servizio, dei limiti e delle clausole: [`EXTERNAL_SERVICES.md`](./EXTERNAL_SERVICES.md).
