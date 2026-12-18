# Pubblicazione Cloudflare in un comando — runbook operativo

> **Stato: pronto, NON eseguito.** Questa fase prepara la pubblicazione: nessun login, deploy, database remoto, widget o segreto è stato creato in questo lavoro. La pubblicazione avviene **solo dopo l'autorizzazione dell'utente** (account Cloudflare, §G2 di [`PUBLICATION.md`](./PUBLICATION.md)), con il comando unico `npm run publish`. Il piano, i cancelli e i limiti restano quelli di [`PUBLICATION.md`](./PUBLICATION.md) (§0–§6, §7 rollback, §8 checklist) e [`EXTERNAL_SERVICES.md`](./EXTERNAL_SERVICES.md); questo runbook è la guida operativa del comando.

| File | Ruolo |
| --- | --- |
| [`scripts/cloudflare-publish.mjs`](../scripts/cloudflare-publish.mjs) | Orchestratore: auth → D1 → migrazioni → Pages → Turnstile → segreti → build → deploy → verifica. `--dry-run`, `--check`, `--yes`, `--skip-verify`, `--account-id`, `--domain`. |
| [`scripts/verify-deploy.mjs`](../scripts/verify-deploy.mjs) | Verifica HTTP post-deploy (sola lettura) su URL pubblico o locale; tabella PASS/FAIL/SKIP/WARN; exit 1 se c'è un FAIL. |
| [`package.json`](../package.json) | Script: `publish:dry`, `publish:check`, `publish`, `publish:verify`. |
| `.tmp/deploy-secrets.json` | **Locale, ignorato da git**, permessi `600`: ADMIN_TOKEN, sitekey, secret Turnstile, Account ID, URL. Mai in repo/chat. |
| `wrangler.toml` | L'orchestratore scrive qui il `database_id` **solo se è il placeholder** (mostra il diff); non tocca altro. |

---

## 1. Prerequisiti

1. **Account Cloudflare dell'utente** (G2): email verificata, 2FA attiva; Account ID disponibile. Guida: [`PUBLICATION.md`](./PUBLICATION.md) §0.2. Nessun account/credenziale è condiviso o versionato.
2. **Repository**: `FERRARA_STUDY_MAP/`, Node ≥ 22, dipendenze installate (`npm ci`), `wrangler` 4.176.x in `node_modules` (`npx wrangler --version`). GitHub è già pronto (G3), CI verde (run 8 e 9).
3. **Cancelli**: G1 (MASTER 9,5/10), G4–G9, G11 chiusi; G10 confermato dall'utente; G12 verificato a ogni push. Dettaglio: [`PUBLICATION.md`](./PUBLICATION.md) §1. Se un cancello è aperto, **non pubblicare**.
4. **Nessun segreto nel repository**: `.env*`, `.tmp/`, `dist/`, `.wrangler/` sono in `.gitignore`; `.tmp/deploy-secrets.json` non va committato né condiviso.
5. **Autorizzazione Cloudflare** (§2): una delle tre modalità. Senza autorizzazione `npm run publish` si ferma con istruzioni; `npm run publish:dry` funziona comunque.
6. **Permessi**: con API token servono *Account Settings Read*, *D1 Edit*, *Cloudflare Pages Edit*, *Account Turnstile Edit* (per creare il widget). Con `wrangler login` (OAuth) tutto funziona tranne, con ogni probabilità, la creazione del widget Turnstile (vedi §2.4 e §9).

---

## 2. Autorizzazione (una volta sola, a carico dell'utente)

### 2.1 Login wrangler (browser o device code)

```bash
npx wrangler login            # apre il browser; la sessione resta su questa macchina
# oppure, senza browser (es. macchina remota/SSH):
npx wrangler login --device   # mostra un codice da inserire su https://dash.cloudflare.com/device
npx wrangler whoami           # verifica: email, account, permessi
```

Il token OAuth viene salvato da wrangler in `~/.config/.wrangler/config/default.toml` (oppure `$XDG_CONFIG_HOME/.wrangler/config/default.toml`, o `~/.wrangler/config/default.toml` se esiste la cartella legacy). Lo script lo legge da lì per le chiamate API dirette (Turnstile) e usa `wrangler` per tutto il resto.

### 2.2 API token + Account ID in file (alternativa, consigliata se il login OAuth non basta per Turnstile)

```bash
mkdir -p ~/.config/fsm && chmod 700 ~/.config/fsm
printf '%s' '<API_TOKEN>' > ~/.config/fsm/cloudflare-token && chmod 600 ~/.config/fsm/cloudflare-token
printf '%s' '<ACCOUNT_ID>' > ~/.config/fsm/cloudflare-account && chmod 600 ~/.config/fsm/cloudflare-account
```

- `cloudflare-account` contiene **solo** l'Account ID (32 caratteri esadecimali). È un identificativo, non un segreto, ma non va pubblicato.
- `cloudflare-token` è un segreto: token minimale, scadenza breve, revocabile; **mai** in chat, repo o log. Lo script non lo stampa e lo redige dall'output dei comandi.
- Precedenza: `--account-id` > `CLOUDFLARE_ACCOUNT_ID` > `~/.config/fsm/cloudflare-account` > unico account visibile da `wrangler whoami`. Con più account visibili e nessuna scelta esplicita, lo script si ferma elencandoli.
- `FSM_CONFIG_DIR` permette di usare una cartella diversa da `~/.config/fsm` (utile per prove).

### 2.3 Variabili d'ambiente (alternative)

`CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` funzionano come override; `ADMIN_TOKEN` (≥ 16 caratteri) e `TURNSTILE_SITE_KEY`/`TURNSTILE_SECRET_KEY` (widget creato a mano) sono letti dall'ambiente se presenti. Vedi [`.env.example`](../.env.example).

### 2.4 Turnstile e limiti dell'OAuth di wrangler

Lo script crea/riusa il widget via API (`POST /accounts/{id}/challenges/widgets`, `domains: [hostname del progetto]`, `mode: "managed"`) usando il token API o il token OAuth di wrangler; in fallback usa `wrangler turnstile widget ...` (comando alpha di wrangler 4.176). I permessi OAuth di wrangler **non includono uno scope Turnstile dedicato**: se l'API risponde 401/403, lo script stampa le alternative:
1. creare il widget dal dashboard (**Turnstile → Add widget**: nome `Ferrara Study Map`, hostname `ferrara-study-map.pages.dev` o l'URL reale del progetto, modalità *Managed*) e lanciare `TURNSTILE_SITE_KEY=... TURNSTILE_SECRET_KEY=... npm run publish`;
2. oppure salvare in `~/.config/fsm/cloudflare-token` un API token con *Account → Turnstile → Edit*.

La **site key** è pubblica (finisce nel bundle); la **secret** è segreta (segreto Pages + `.tmp/deploy-secrets.json`). Non incollare nessuna delle due in chat.

---

## 3. Comando unico: `npm run publish`

```bash
npm run publish:dry      # piano + precondizioni locali; NESSUNA modifica; funziona senza auth (exit 0 se i prerequisiti locali ci sono)
npm run publish:check    # preflight con auth: legge lo stato (D1, migrazioni, Pages, Turnstile, segreti) SENZA modifiche; exit 0 se publish può procedere, 1 se c'è un blocco
npm run publish          # esegue tutto: auth → D1 → migrazioni → Pages → Turnstile → segreti → build → deploy → verifica
npm run publish:verify   # verifica post-deploy su https://ferrara-study-map.pages.dev (o --url <url>)
```

Opzioni di `publish` (passare dopo `--`, es. `npm run publish -- --yes`):

| Opzione | Effetto |
| --- | --- |
| `--yes`, `-y` | non chiede conferma (in sessione non interattiva la conferma è già saltata) |
| `--skip-verify` | salta la verifica automatica finale (stampa il comando per eseguirla) |
| `--account-id <id>` | forza l'Account ID (override di env/file/whoami) |
| `--domain <host>` | forza l'hostname del widget Turnstile (default: dominio `.pages.dev` del progetto) |

Flusso tipico: `npm run publish:dry` → (se serve) `npm run publish:check` → `npm run publish` → la verifica parte da sola; se qualcosa fallisce, il comando esce con exit 1 e indica il rollback.

---

## 4. Cosa fa ogni passo

| # | Passo | Comandi / API | Idempotenza e note |
| --- | --- | --- | --- |
| 1 | **Autorizzazione + Account ID** | `wrangler whoami --json`; legge token/account da env/`~/.config/fsm/` o OAuth da `default.toml` | Se manca l'auth: esce con `npx wrangler login` / `--device` o i file di §2.2. Nessun login automatico. |
| 2 | **D1 + `wrangler.toml`** | `wrangler d1 list --json`; se `ferrara-study-map` manca → `wrangler d1 create ferrara-study-map` (fallback API `POST /accounts/{id}/d1/database`); `database_id` scritto in `wrangler.toml` **solo se placeholder** (diff stampato); `wrangler d1 migrations apply ferrara-study-map --remote --force` | Riusa il DB esistente; non riscrive `wrangler.toml` se già allineato. **Blocca** se `wrangler.toml` punta a un `database_id` diverso dal DB `ferrara-study-map` o inesistente. Le migrazioni sono idempotenti (wrangler salta quelle applicate). |
| 3 | **Progetto Pages** | `wrangler pages project list --json`; se manca → `wrangler pages project create ferrara-study-map --production-branch main` (fallback API `POST /accounts/{id}/pages/projects`) | Riusa il progetto; ricava l'URL di produzione dal dominio `.pages.dev` (atteso `https://ferrara-study-map.pages.dev`); legge il branch di produzione via API e usa quello per il deploy (`--branch main` nel caso normale). |
| 4 | **Widget Turnstile** | riusa il widget `Ferrara Study Map` (o per hostname) e ne recupera la secret; altrimenti `POST /accounts/{id}/challenges/widgets` con `{name, domains:[host], mode:"managed"}`; fallback `wrangler turnstile widget ...`; override `TURNSTILE_SITE_KEY`/`TURNSTILE_SECRET_KEY` | Riusa il widget esistente. Se il widget non include l'hostname, avvisa (aggiungerlo dal dashboard). Con secret già salvato in `.tmp/deploy-secrets.json` e API non raggiungibile, usa i valori salvati. |
| 5 | **Segreti Pages** | `wrangler pages secret put ADMIN_TOKEN --project-name ferrara-study-map` e `... TURNSTILE_SECRET_KEY` (valore via **stdin**) | `ADMIN_TOKEN`: da env, altrimenti da `.tmp/deploy-secrets.json`, altrimenti **generato 32 hex** (`crypto.randomBytes(16)`); se esiste già sul progetto ma il valore è ignoto in locale **non lo sovrascrive** (avvisa). Salva tutto in `.tmp/deploy-secrets.json` con permessi `600`; a schermo solo le ultime 4 cifre. |
| 6 | **Build** | controllo `node scripts/build-third-party-notices.mjs --check`; `VITE_TURNSTILE_SITE_KEY=<sitekey> npm run build` | Build locale con la site key pubblica; verifica che `dist/index.html`, `dist/_headers`, `dist/_routes.json` esistano e che la site key sia nel bundle `dist/assets/index-*.js`. `ADMIN_TOKEN`/`TURNSTILE_SECRET_KEY`/token Cloudflare sono rimossi dall'ambiente della build. |
| 7 | **Deploy** | `wrangler pages deploy dist --project-name ferrara-study-map --branch <branch di produzione>` | Carica `dist/` + `functions/` (Pages Functions). Riusa/crea il deployment; se il branch non è quello di produzione, avvisa e verifica l'URL di produzione. |
| 8 | **Verifica** | attende `/api/health` (fino a ~40 s) e lancia `node scripts/verify-deploy.mjs --url <URL>` | Exit 1 se la verifica fallisce. `--skip-verify` salta il passo. |

**Cosa non fa**: login, creazione account, commit/push, dominio custom, invio di email, backup D1 automatico, stampa di segreti, modifiche a `src/`, `tests/`, `functions/`, `public/`, `wrangler.toml` (oltre al `database_id` placeholder), `docs/PUBLICATION.md`.

---

## 5. ADMIN_TOKEN, sitekey e secret Turnstile

- **ADMIN_TOKEN**: codice di accesso alla moderazione (`/#/admin` → `POST /api/admin/session`). Minimo 16 caratteri; lo script genera 32 hex casuali se assente. È salvato in `.tmp/deploy-secrets.json` (`adminToken`) e come segreto Pages. **Non** è nel bundle né in `wrangler.toml`. Se lo perdi: ruotalo con `ADMIN_TOKEN=$(openssl rand -hex 32) npm run publish` (o cancellalo dal dashboard e rilancia). La rotazione invalida le sessioni admin.
- **Site key Turnstile** (pubblica): `turnstileSiteKey` in `.tmp/deploy-secrets.json` e `VITE_TURNSTILE_SITE_KEY` nella build; finisce nel bundle JS. Senza site key il widget non compare.
- **Secret Turnstile** (segreta): `turnstileSecretKey` in `.tmp/deploy-secrets.json` e segreto Pages `TURNSTILE_SECRET_KEY`; usata da `functions/_lib/core.ts` su `siteverify`. Senza secret la verifica anti-spam è saltata (solo sviluppo).
- **Hostname del widget**: il dominio `.pages.dev` del progetto (atteso `ferrara-study-map.pages.dev`); con `--domain` si forza. Se aggiungi un dominio custom, aggiungilo anche al widget dal dashboard Turnstile.
- **File segreti**: `.tmp/deploy-secrets.json` (permessi `600`, `.tmp/` in `.gitignore`): `project`, `accountId`, `url`, `adminToken`, `turnstileSiteKey`, `turnstileSecretKey`, `updatedAt`. Conservane una copia in un password manager e non condividerlo. Non è mai stampato in chiaro: solo `…ultime4`.
- **Verifica del bundle**: `npm run publish:verify` controlla che nel bundle ci sia una site key reale (`0x4AAAAAA…`), che non ci siano segreti/riferimenti interni (`ADMIN_TOKEN`, `TURNSTILE_SECRET_KEY`, `siteverify`, …) e che `POST /api/reports` senza token Turnstile risponda 400/503.

---

## 6. Verifica post-deploy

```bash
npm run publish:verify                                   # URL pubblico di default
npm run publish:verify -- --url https://<progetto>.pages.dev
node scripts/verify-deploy.mjs --url http://127.0.0.1:8787   # verifica locale (sola lettura)
```

Lo script è **sola lettura via HTTP**: nessuna credenziale, nessuna scrittura su D1 (nessun voto o segnalazione). Esiti: `PASS`, `FAIL` (exit 1), `SKIP` (non applicabile), `WARN` (anomalia non bloccante); `exit 0` se nessun `FAIL`.

| Controllo | Cosa verifica |
| --- | --- |
| `health` | `GET /api/health` → 200, `ok:true`, JSON, `no-store`, `nosniff` |
| `index-html` | `/` → 200 HTML, `div#root`, titolo, asset referenziati, `Cache-Control: no-cache` |
| `header-base`, `header-csp` | `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`; CSP con Turnstile e tile OpenFreeMap, `frame-ancestors 'none'`, `worker-src 'self' blob:` |
| `header-hsts`, `header-permissions-policy`, `https`, `cloudflare-edge` | specifici di Cloudflare: `Strict-Transport-Security: max-age=31536000`, `Permissions-Policy`, HTTPS, edge (`cf-ray`/`server`); in locale sono `SKIP` con motivo |
| `notices` | `/THIRD_PARTY_NOTICES.txt` → 200 `text/plain`, licenze MapLibre/OSM/OpenFreeMap |
| `map-style`, `map-style-dark` | `/map-style.json` e `/map-style-dark.json` → 200 JSON, layer e sources, tema scuro diverso |
| `landmarks-manifest`, `landmarks-glb` | `/models/landmarks/manifest.json` (5 monumenti) e i 5 `.glb` (magic `glTF`) |
| `manifest-webmanifest`, `sw` | manifest PWA (`start_url` con `?fonte=pwa`, icone) e `/sw.js` (workbox + precache) |
| `cache-assets`, `cache-photos`, `cache-icons`, `cache-sw-manifest` | `assets` `max-age=31536000, immutable`; foto/icone `max-age=2592000`; `sw.js` e manifest `no-cache` (quest'ultimo solo su Cloudflare: in locale `SKIP`) |
| `api-ratings-get`, `api-rating-summary`, `api-admin-protected` | `GET /api/ratings` → 405; `GET /api/ratings/biblioteca-lettere` → 200 JSON `no-store`; `GET /api/admin/reports` senza sessione → 401/503 |
| `api-404`, `static-404`, `spa-fallback` | `/api/...` inesistente → 404 JSON; risorsa inesistente `.txt` → 404; path senza estensione → 404 o fallback HTML accettato |
| `turnstile-sitekey`, `reports-no-turnstile` | site key reale nel bundle; `POST /api/reports` senza token → 400 (anti-spam) o 503 (siteverify non raggiungibile), 429 = WARN rate limit; 200 = FAIL (Turnstile non attivo). In locale `SKIP` con motivo |
| `bundle-secrets` | nessun segreto/riferimento interno nel bundle pubblico |

**In locale** (`--url http://127.0.0.1:8787`, loopback): i controlli Cloudflare-specifici sono `SKIP`/`WARN` con motivo; `auth`, `static-404`, `spa-fallback` e `reports-no-turnstile` tengono conto del comportamento del server Node (che non applica `public/_headers` e salta Turnstile senza secret). La verifica completa si fa sull'URL pubblico con `npm run publish:verify`.

### 6.1 Checklist §6 di `PUBLICATION.md` (cosa è automatico e cosa resta manuale)

| §6 `PUBLICATION.md` | Automatico in `publish:verify` | Manuale (dopo il deploy) |
| --- | --- | --- |
| 1. Home, mappa, tile, attribuzione | `index-html`, `map-style*` | apertura reale, tile e credito `.map-credit` visibili |
| 2. 18 sale, filtri, deep link `/#/aperto` | — | navigazione e filtri su desktop/mobile |
| 3. Manifest, icone, installazione PWA, SW | `manifest-webmanifest`, `sw` | installazione PWA, `?fonte=pwa` |
| 4. Prova offline | — | modalità offline dopo prima visita |
| 5. Cache dopo un deploy | `cache-*` | nuova versione servita senza restare bloccati |
| 6. Header, Content-Type, HTTPS | `header-*`, `https`, `cache-*` | — |
| 7. `/api/health` | `health` | — |
| 8. Voto valido/rifiutato/429 | `api-rating-summary`, `api-ratings-get` | voto reale e limite 40/ora (non testato per non scrivere voti) |
| 9. Segnalazione valida/429/testo | `reports-no-turnstile` (solo rifiuto senza token) | invio reale con Turnstile, 6/ora, validazione |
| 10. Admin negato/consentito | `api-admin-protected` | login `/#/admin` con ADMIN_TOKEN, token errato |
| 11. Nessun dato personale nelle risposte/log | `bundle-secrets` | ispezione log dashboard/`wrangler tail` |
| 12. Persistenza tra deploy | — | nuova segnalazione prima/dopo un redeploy |
| 13. Turnstile (token mancante/valido/riuso) | `reports-no-turnstile`, `turnstile-sitekey` | submit reale con widget |
| 14. Body > 8 KiB, metodi non previsti | `api-ratings-get` (405) | body grande e metodi |
| 15. Nessun segreto nel bundle | `bundle-secrets`, `turnstile-sitekey` | — |
| 16. ADMIN_TOKEN non in URL/log/errori | — | ispezione manuale |
| 17. Attribuzione e Licenze | `notices`, `map-style*` | pagina Info → Note legali |
| 18. Crediti fotografici | — | Info → crediti |
| 19. Privacy aggiornata | — | Info → privacy |
| 20. Nessun dato di terzi | — | revisione contenuti |

Prima di dichiarare pubblicato: eseguire `npm run publish:verify` (exit 0) **e** la colonna manuale qui sopra; annotare data ed esito.

---

## 7. Rollback

1. **Statico**: dashboard Pages → progetto → **Deployments** → deployment precedente → **Rollback to this deployment**. Retention: 30 giorni e i 100 deployment più recenti. In alternativa `wrangler pages deployment list --project-name ferrara-study-map` e rollback dal dashboard.
2. **D1**: prima di una migrazione che cambia lo schema, esporta il DB: `npx wrangler d1 export ferrara-study-map --remote --output .tmp/d1-backup-$(date +%Y%m%d-%H%M).sql` (file locale, non committare). `wrangler d1 migrations apply` cattura un backup; Time Travel copre 7 giorni (max 10 ripristini/10 min). Un rollback dello statico **non** ripristina lo schema D1: coordina le due cose.
3. **Segreti**: se un token/secret è esposto, ruotalo (dashboard o `wrangler pages secret put`) e ridistribuisci; ruotare `ADMIN_TOKEN` invalida le sessioni admin. `.tmp/deploy-secrets.json`: aggiornalo o eliminalo se compromesso.
4. **Widget Turnstile**: dashboard Turnstile → widget → Delete/Rotate; se ruoti la secret, aggiorna `TURNSTILE_SECRET_KEY` (env o dashboard) e rilancia `npm run publish`.
5. **Dopo un rollback**: `npm run publish:verify -- --url https://ferrara-study-map.pages.dev` (la produzione ripristinata deve tornare verde).

---

## 8. Aggiornamenti futuri

- **Percorso CLI (consigliato qui)**: `npm run publish` è idempotente: riusa D1/Pages/widget, riallinea i segreti noti, ricostruisce `dist/` con la site key e rifà il deploy; la verifica parte da sola. Con `--yes` non chiede conferma.
- **Git integration** (opzionale, non attiva): collega il repo a Pages dal dashboard (Production branch `main`, build `npm run build`, output `dist`, `NODE_VERSION=22`, variabile di build `VITE_TURNSTILE_SITE_KEY`). Ogni push su `main` avvia una build; i segreti restano quelli del progetto. In tal caso `db:migrate:remote` va eseguito a mano quando cambia lo schema.
- **Prima di ogni aggiornamento**: `npm run test:unit`, `npm run test:worker`, `npm run notices:check`, build/E2E come da CI; poi `npm run publish:check` e `npm run publish`.
- **Dopo ogni aggiornamento**: `npm run publish:verify`; controllare la nuova versione della PWA (autoUpdate) e i dati persistenti.

---

## 9. Troubleshooting

| Sintomo / errore | Causa probabile | Rimedio |
| --- | --- | --- |
| `Cloudflare non è autorizzato su questa macchina` | nessun login OAuth, nessun token | `npx wrangler login` / `--device`, oppure token+account in `~/.config/fsm/` (§2.2); verifica con `npx wrangler whoami` |
| `token ... non è valido o è scaduto` | token revocato/scaduto o permessi mancanti | rigenera il token o rifai login; permessi: Account Settings Read, D1 Edit, Pages Edit, Turnstile Edit |
| `Più account Cloudflare visibili` | token su più account | scrivi l'ID in `~/.config/fsm/cloudflare-account`, `CLOUDFLARE_ACCOUNT_ID` o `--account-id` |
| `wrangler.toml punta a database_id ... ma il database ... ha id ...` | `database_id` non allineato al DB `ferrara-study-map` | allinea `wrangler.toml` al DB corretto, oppure riporta il placeholder e rilancia |
| `Il database_id in wrangler.toml ... non corrisponde a nessun database` | DB cancellato/ID errato | ripristina il DB o riporta il placeholder `00000000-0000-0000-0000-000000000000` e rilancia |
| `Impossibile elencare i database D1` / `progetti Pages` (401/403) | token senza permessi o OAuth scaduto | controlla `npx wrangler whoami` e i permessi; rifai login/token |
| Migrazioni remote fallite | binding/`database_id` errato, permessi D1, SQL non valido | `npx wrangler d1 migrations list ferrara-study-map --remote`, controlla l'output, la migrazione viene rollbackata; backup/Time Travel §7 |
| `Creazione del widget Turnstile non riuscita` (API 401/403) | OAuth wrangler senza scope Turnstile | crea il widget dal dashboard e usa `TURNSTILE_SITE_KEY`/`TURNSTILE_SECRET_KEY`, oppure API token con Turnstile Edit (§2.4) |
| `il widget esistente non include l hostname ...` | widget creato per un altro dominio | aggiungi l'hostname dal dashboard Turnstile (o `--domain`), rilancia |
| `Impossibile impostare il segreto Pages ...` | permessi Pages mancanti o progetto assente | verifica `npx wrangler pages secret list --project-name ferrara-study-map`; controlla i permessi |
| `ADMIN_TOKEN: già presente sul progetto e non disponibile in locale` | segreto impostato in passato, `.tmp/deploy-secrets.json` assente | se lo conosci esporta `ADMIN_TOKEN=...` e rilancia; altrimenti ruotalo con `ADMIN_TOKEN=$(openssl rand -hex 32) npm run publish` o cancellalo dal dashboard |
| Build fallita | errori TypeScript/Vite o notice non aggiornate | correggi; `npm run notices` se richiesto; nessun deploy viene eseguito |
| `La site key Turnstile non compare nel bundle` | `.env` sovrascrive `VITE_TURNSTILE_SITE_KEY` o build parziale | rimuovi/aggiorna `.env`, rilancia `npm run publish` |
| Deploy fallito (`project does not exist`, 403) | progetto Pages assente o permessi | `npx wrangler pages project create ferrara-study-map --production-branch main`, controlla `whoami` |
| Dopo il deploy `/api/health` → 503 `Servizio non configurato.` o 500 | binding D1 `DB` non collegato al progetto (o `database_id` errato) | verifica che `wrangler.toml` abbia `[[d1_databases]] binding = "DB"` e `database_id` reale, poi rilancia `npm run publish` (il deploy deve essere rifatto dopo la correzione) |
| `POST /api/reports` senza token risponde 200 | `TURNSTILE_SECRET_KEY` non impostata sul progetto | imposta il segreto (`npm run publish` lo fa) e **ridistribuisci**; verifica con `publish:verify` |
| Turnstile: il widget non compare / submit rifiutato | site key non nel bundle o hostname non autorizzato | `publish:verify` (turnstile-sitekey / reports-no-turnstile); aggiungi l'hostname al widget; ricostruisci |
| `verify-deploy`: 429 su `reports-no-turnstile` | rate limit 6/ora segnalazioni già raggiunto dalla stessa rete | WARN non bloccante: riprova più tardi o da un'altra rete |
| `verify-deploy`: FAIL `header-hsts`/`header-permissions-policy` | `_headers` non applicato (deploy senza `dist/_headers` o proxy) | controlla che `dist/_headers` esista e che l'URL sia servito da Cloudflare Pages; rifai il deploy |
| URL del progetto diverso da `ferrara-study-map.pages.dev` | nome occupato o progetto preesistente | lo script usa il dominio reale e avvisa; aggiorna l'hostname del widget Turnstile e usa `--url` in `publish:verify` |
| Nota: in ambienti con agente AI `wrangler pages project create/deploy` può delegare a Workers se il progetto Pages non esiste | comportamento di wrangler 4.176 per progetti nuovi | lo script crea prima il progetto Pages (e ha fallback API); se vedi la delega, crea il progetto via dashboard/API e rilancia; il runner dell'utente non è un agente |

---

## 10. Cosa è stato verificato e cosa no (onestà)

**Verificato in questo lavoro (senza auth, senza deploy)**
- `node scripts/cloudflare-publish.mjs --dry-run` → exit 0, piano e precondizioni descritti senza autorizzazione (Node 22.23.2, wrangler 4.176.0, placeholder, migrazioni, notice, `dist/`).
- `node scripts/cloudflare-publish.mjs --check` senza auth → exit 1, tabella con FAIL `autorizzazione Cloudflare` e indicazioni `wrangler login` / `--device` / token.
- `node scripts/verify-deploy.mjs --url http://127.0.0.1:8796` (server locale avviato con `PORT=8796 DATA_DIR=.tmp/audit-deploy-prep ADMIN_TOKEN=auth-audit-token-1234567890`, `dist/` corrente) → **21 PASS · 0 FAIL · 7 SKIP · 0 WARN**, exit 0: health, HTML+CSP+header base, notice, map-style chiaro/scuro, manifest+5 GLB, webmanifest, SW, cache asset/foto/icone, API ratings/admin/404, 404 statico, fallback SPA, bundle senza segreti; SKIP con motivo per HSTS, Permissions-Policy, HTTPS, edge, cache `_headers` (sw/manifest), site key e Turnstile (locali).
- Nota: il server `127.0.0.1:8787` indicato nel brief è stato fermato durante il lavoro (la porta risultava chiusa); la verifica locale è stata eseguita su un server equivalente avviato su `8796`. Lo script funziona identico su `--url http://127.0.0.1:8787` quando il server è attivo.
- API e comandi verificati ispezionando `wrangler` 4.176.0 installato (`node_modules/wrangler/wrangler-dist/cli.js`): `whoami --json`, `d1 list --json`, `d1 create`, `d1 migrations apply/list`, `pages project list --json`, `pages secret put/list`, `pages deploy`, `turnstile widget list/create/get --json`, endpoint Turnstile `POST/GET /accounts/{id}/challenges/widgets` (campo `domains`, non `hostnames`), path OAuth `~/.config/.wrangler/config/default.toml`.

**Non verificato (richiede autorizzazione e deploy reali — non eseguiti per vincolo)**
- Login Cloudflare, creazione D1/Pages/Turnstile, scrittura `wrangler.toml`, applicazione migrazioni remote, `pages secret put`, build con site key reale, deploy, verifica su URL pubblico, rollback.
- In particolare non è stato possibile provare dal vivo: (a) se il token OAuth di wrangler possa creare widget Turnstile (probabile 401/403: fallback documentato in §2.4); (b) il formato esatto dell'output di `wrangler whoami --json` con account reali (gestiti più campi possibili: `id`/`account.id`); (c) il comportamento reale di `_headers` su Pages per HSTS/Permissions-Policy/cache (atteso come da `public/_headers`); (d) la risposta 404 statica di Pages (lo script accetta 404; il fallback SPA HTML è accettato come non bloccante).
- I 20 punti della checklist §6 restano da eseguire sull'URL pubblico; la tabella §6.1 distingue automatico e manuale.

---

## 11. Riferimenti

- [`docs/PUBLICATION.md`](./PUBLICATION.md) — cancelli G1–G12, procedura A–I, §6 verifiche, §7 rollback, §8 checklist.
- [`docs/EXTERNAL_SERVICES.md`](./EXTERNAL_SERVICES.md) — limiti Free, Turnstile, D1, Pages, costi.
- [`docs/DATABASE.md`](./DATABASE.md) — schema D1 e migrazioni; [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md) — API e routing.
- [`scripts/deploy-pages.mjs`](../scripts/deploy-pages.mjs) e [`scripts/deploy-preflight.mjs`](../scripts/deploy-preflight.mjs) — preflight/deploy precedenti (restano disponibili).
- [`FERRARA_STUDY_MAP_CHECKLIST.md`](../FERRARA_STUDY_MAP_CHECKLIST.md) — Fase 8 (pubblicazione).
- [`README.md`](../README.md) — comandi del progetto.
