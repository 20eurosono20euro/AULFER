# Servizi esterni: limiti, termini e costi reali

- **Progetto**: FERRARA STUDY MAP
- **Redatto da**: `services-researcher` (subagent di `lead`)
- **Data di consultazione**: 2026-12-14; integrazioni e verifiche del 2026-12-15 (licenze del software, §8–§10)
- **Metodo**: solo fonti ufficiali (documentazione del fornitore, termini di servizio, pagine di prezzo, testi legali delle licenze). Ogni affermazione è accompagnata dall'URL esatto e dalla data di consultazione. Nessun dato è stimato: quando un limite o una clausola non è pubblicato, la voce è marcata **non reperito**.
- **Convenzione**: *non reperito* = assenza verificata del dato nella documentazione ufficiale consultata, non assenza del limite nella realtà.

---

## Tabella riassuntiva

| Servizio | Cosa usiamo | Piano gratuito | Limiti verificati | Fonte | Consultato | Rischi |
| --- | --- | --- | --- | --- | --- | --- |
| **OpenFreeMap** | Tile vettoriali + stile Liberty (`tiles.openfreemap.org`) | Pubblico, senza registrazione | Nessun limite numerico dichiarato su richieste/bandwidth; nessuna API key; nessun SLA; download offline max 3.000 tile / 50 MB / 4 richieste parallele | [openfreemap.org](https://openfreemap.org/) | 2026-12-14 | Servizio donation-funded, può cessare senza preavviso; nessuna garanzia |
| **Cloudflare Pages** | Hosting statico della PWA | Free | 500 build/mese, 1 build alla volta, timeout 20 min; 20.000 file; 25 MiB per file; 100 progetti/account; 100 domini custom; retention deployment 30 giorni / 100 deployment; `_redirects` 2.100 regole; `_headers` 100 regole; richieste agli asset statici gratuite e illimitate | [limiti Pages](https://developers.cloudflare.com/pages/platform/limits/) | 2026-12-14 | Limite bandwidth numerico **non reperito**; Pages non è più la piattaforma raccomandata per i nuovi progetti |
| **Cloudflare Workers** | Funzioni serverless (form, API) | Free | 100.000 richieste/giorno; 10 ms CPU/invocazione; 128 MB RAM; 50 subrequest; 100 Workers; 5 cron trigger/account; 64 MiB per Worker; 20.000 file statici | [limiti Workers](https://developers.cloudflare.com/workers/platform/limits/) | 2026-12-14 | Superata la quota giornaliera le richieste falliscono; 10 ms CPU sono pochi per elaborazioni non banali |
| **Cloudflare D1** | Database SQLite (contenuti dinamici) | Free (Workers Free) | 5 M righe lette/giorno; 100.000 righe scritte/giorno; 5 GB storage totale; 10 database; 500 MB per database; Time Travel 7 giorni; 50 query per invocazione Worker | [pricing D1](https://developers.cloudflare.com/d1/platform/pricing/) · [limiti D1](https://developers.cloudflare.com/d1/platform/limits/) | 2026-12-14 | Al superamento delle quote le query falliscono; storage pieno = bisogna cancellare dati |
| **Cloudflare Turnstile** | Anti-bot sui form | Free | 20 widget/account; 10 hostname per widget; challenge illimitate; analytics 7 giorni; niente Cina; niente ephemeral ID | [piani Turnstile](https://developers.cloudflare.com/turnstile/plans/) | 2026-12-14 | 20 widget sono un tetto per account; analytics a 7 giorni |
| **GitHub** | Repo pubblico, sorgenti, issue | Free | Repo pubblici e collaboratori illimitati; runner standard gratuiti sui repo pubblici; repo consigliato ≤ 10 GB; push max 2 GB; oggetto max 100 MB; 5.000 branch; 1.000 PR aperte | [piani GitHub](https://docs.github.com/en/get-started/learning-about-github/githubs-plans) · [limiti repo](https://docs.github.com/en/repositories/creating-and-managing-repositories/repository-limits) | 2026-12-14 | Nessuna policy di cancellazione per inattività trovata; GitHub può sospendere/terminare "at any time, with or without cause" |
| **Wikimedia Commons** | Foto dei luoghi | Gratuito | Nessun limite d'uso, ma ogni file ha la sua licenza (CC BY-SA 4.0, CC BY-SA 3.0, CC0, pubblico dominio): obblighi di attribuzione, link alla licenza, indicazione delle modifiche, ShareAlike per le opere derivate | [riuso](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia) · [licensing](https://commons.wikimedia.org/wiki/Commons:Licensing) | 2026-12-14 | Licenza diversa per ogni foto; WMF non fornisce garanzie; possibili diritti di personalità/marchi |
| **`*.pages.dev`** | URL pubblico della PWA | Incluso | Sottodominio generato automaticamente al primo deployment (`<PROGETTO>.pages.dev`); alias di preview per branch | [direct upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) | 2026-12-14 | Il nome è legato al progetto; nessuna garanzia di disponibilità del dominio |
| **`*.workers.dev`** | URL delle funzioni | Incluso | Sottodominio incluso nell'account; trattato come "Free website" per progetti personali/hobby, non business-critical | [workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) | 2026-12-14 | Cloudflare stessa sconsiglia `workers.dev` per la produzione |

> Nessuno di questi servizi è stato acquistato: il progetto usa esclusivamente piani gratuiti e sottodomini gratuiti. Non è richiesto l'acquisto di un dominio.

---

## 1. OpenFreeMap

### 1.1 Cosa usiamo
Tile vettoriali e stile Liberty serviti da `https://tiles.openfreemap.org/styles/liberty` (copia locale in `research/liberty-style.json`).

### 1.2 Licenza e API key
La home page dichiara che l'istanza pubblica è **completamente gratuita**:

> "completely free: there are no limits on the number of map views or requests. There's no registration, no user database, no API keys, and no cookies."
> — <https://openfreemap.org/>, consultato il 2026-12-14

Quindi: **nessuna API key**, nessuna registrazione, nessun cookie. L'uso commerciale è ammesso (la pagina lo dichiara esplicitamente).

Attenzione alla distinzione tra **codice** e **dati/stili**:

- il progetto OpenFreeMap è distribuito con licenza **MIT** (MIT License, Copyright (c) 2023 Zsolt Ero);
- il codice di OpenMapTiles è **BSD 3-Clause**, il design degli stili è **CC BY 4.0**;
- i font Noto Sans sono **SIL OFL 1.1**, le icone Maki **CC0 1.0**, i dati Natural Earth sono **pubblico dominio**;
- i **dati** geografici sono OpenStreetMap (ODbL), come indicato dall'attribuzione richiesta.

> Fonte: <https://raw.githubusercontent.com/hyperknot/openfreemap/main/LICENSE.md>, consultato il 2026-12-14.

### 1.3 Limiti dichiarati
Non esiste un limite numerico pubblicato per l'istanza pubblica: la home parla di "no limits on the number of map views or requests". Questo è un **impegno descrittivo, non un contratto di livello di servizio**: i termini di servizio non contengono alcun SLA.

L'unico limite numerico esplicito riguarda i **download offline** (funzionalità diversa dall'uso online): massimo **3.000 tile**, **50 MB**, **4 richieste parallele**, con **User-Agent univoco**.

> Fonte: <https://openfreemap.org/>, consultato il 2026-12-14.

### 1.4 Attribuzione
L'attribuzione richiesta è:

> "OpenFreeMap © OpenMapTiles Data from OpenStreetMap"

La parte «OpenFreeMap» è opzionale; MapLibre GL JS inserirebbe automaticamente l'attribuzione OpenStreetMap, ma nel progetto il controllo attribuzione è stato rimosso su richiesta del committente (revisione 12): il credito obbligatorio resta la riga statica `.map-credit` sempre visibile, con i 3 link (OpenStreetMap, OpenMapTiles, OpenFreeMap), in overlay sopra il foglio e in colonna in basso a destra.

> Fonte: <https://openfreemap.org/>, consultato il 2026-12-14.

### 1.5 Sostenibilità economica
OpenFreeMap è finanziato da donazioni. Il README del progetto descrive:

- è la basemap di produzione di MapHub da giugno 2024;
- due server `linux_host` in round-robin con DNS e certificati Let's Encrypt;
- banda sponsorizzata da Cloudflare;
- download settimanali dell'intero pianeta (circa 344 GB sul server, con retention di 4 settimane più il primo run di ciascuno degli ultimi 6 mesi).

> Fonte: <https://raw.githubusercontent.com/hyperknot/openfreemap/main/README.md>, consultato il 2026-12-14.

Un'indisponibilità del funder o un cambio di politica di Cloudflare possono quindi interrompere il servizio.

### 1.6 Rischio di spegnimento e self-hosting
I termini di servizio (Hyperknot Software Kft., Ungheria; ultimo aggiornamento 24 novembre 2026) dichiarano:

> "We aim to maintain the Site's availability but may discontinue it at any time without notice. When possible, we will announce changes through our X and Bluesky accounts."

Il servizio è fornito "as-is" e senza garanzie; i termini possono cambiare in qualsiasi momento; si applica il diritto ungherese.

> Fonte: <https://openfreemap.org/tos/>, consultato il 2026-12-14.

**Self-hosting possibile** (documentazione ufficiale):

- pianeta su `linux_host` ≈ **170 GB**; con `auto_update: false` servono **200 GB**, con `auto_update: true` **400 GB**;
- la generazione delle tile richiede **1 TB di SSD** e **64 GB di RAM**, con picco ≈ **500 GB**; con upload su R2 servono ≈ **3,5 TB** di bucket;
- Ubuntu 24.04+, server pulito con sudo (lo script modifica nginx); dietro Cloudflare va aggiunta una trasformazione che rimuove l'header `Origin`;
- la documentazione consiglia un **Contabo Storage VPS da €4,5/mese** per il pianeta.

> Fonte: <https://raw.githubusercontent.com/hyperknot/openfreemap/main/docs/self_hosting.md>, consultato il 2026-12-14.

Nota: il costo di banda del self-hosting non è documentato da OpenFreeMap e **non è stato reperito**; il piano Cloudflare R2 non è oggetto di questa ricerca.

### 1.7 Capacità osservata (non garanzia)
Il blog del progetto riporta che ad agosto 2025 un singolo sito ha generato **100.000 richieste/s** e **3 miliardi di richieste di tile in 24 ore**, con il **99,4% servito dalla cache Cloudflare**. È un indicatore di scala, non una promessa di capacità per il nostro progetto.

> Fonte: <https://openfreemap.org/blog/>, consultato il 2026-12-14.

---

## 2. Cloudflare Pages (piano Free)

### 2.1 Limiti verificati
| Voce | Limite Free |
| --- | --- |
| Build | 1 alla volta; **500 al mese**; timeout **20 minuti** |
| Deployment conservati | **30 giorni** e i **100 più recenti**, più la produzione corrente |
| File per deployment | **20.000** |
| Dimensione massima di un singolo asset | **25 MiB** (oltre: usare R2) |
| Progetti per account | **100** (non aumentabili di routine) |
| Domini custom per progetto | **100** |
| `_redirects` | **2.000** regole statiche + **100** dinamiche = **2.100**; **1.000** caratteri per regola |
| `_headers` | **100** regole; **2.000** caratteri per riga |

> Fonte: <https://developers.cloudflare.com/pages/platform/limits/>, ultimo aggiornamento 28 novembre 2026, consultato il 2026-12-14.

Le Pages Functions **conteggiano nella quota Workers** (stesse 100.000 richieste/giorno del piano Free), come specificato nella stessa pagina.

### 2.2 Banda
La documentazione afferma:

> "On both free and paid plans, requests to static assets are free and unlimited."

e, nella pagina prezzi dei Workers:

> "There are no additional charges for data transfer (egress) or throughput (bandwidth)."

> Fonti: <https://developers.cloudflare.com/pages/functions/pricing/> (aggiornata il 3 dicembre 2026) e <https://developers.cloudflare.com/workers/platform/pricing/> (aggiornata l'8 dicembre 2026), consultate il 2026-12-14.

**Nessun limite numerico di banda per Pages è pubblicato**: la voce va riportata come **non reperito**. Le uniche affermazioni esplicite sono quelle sopra (richieste statiche gratuite e illimitate; nessun addebito per egress/bandwidth).

### 2.3 Uso commerciale
Non è stata trovata alcuna clausola che vieti l'uso commerciale del piano Free di Pages. La limitazione commerciale non è documentata; fanno fede i termini generali sui "Free Services" (vedi §7).

### 2.4 Inattività
Non è stata reperita alcuna policy di Pages che cancelli progetti o deployment per inattività. La retention di 30 giorni riguarda i **deployment**, non il progetto. La voce "cancellazione per inattività" è quindi **non reperito**.

### 2.5 Nota strategica
La pagina introduttiva di Pages ora raccomanda i Workers per i nuovi progetti:

> "For new static sites and full-stack applications, start with Cloudflare Workers."

> Fonte: <https://developers.cloudflare.com/pages/get-started/>, consultato il 2026-12-14.

Pages resta supportato, ma è un segnale di direzione del fornitore: non va promesso che Pages sarà la scelta raccomandata a lungo termine.

---

## 3. Cloudflare Workers, D1 e Turnstile

### 3.1 Workers Free
| Voce | Free |
| --- | --- |
| Richieste | **100.000/giorno** |
| CPU | **10 ms per invocazione** |
| Memoria | **128 MB** |
| Subrequest | **50** |
| Connessioni simultanee | **6** |
| Variabili d'ambiente | **64** |
| Dimensione Worker | **64 MiB** |
| Startup | **1 s** |
| Workers per account | **100** |
| Cron trigger | **5 per account** |
| Asset statici | **20.000 file**, **25 MiB** ciascuno |
| Body richiesta | **100 MB** |

Superata la CPU si riceve l'errore **1102**.

> Fonte: <https://developers.cloudflare.com/workers/platform/limits/>, ultimo aggiornamento 25 novembre 2026, consultato il 2026-12-14.

Il piano Free include "limited usage of Workers, Pages Functions, Workers KV and Hyperdrive" ed è attivo per impostazione predefinita; il piano a pagamento parte da **5 $/mese**.

> Fonte: <https://developers.cloudflare.com/workers/platform/pricing/>, consultato il 2026-12-14.

### 3.2 D1 Free
| Voce | Free |
| --- | --- |
| Righe lette | **5 milioni/giorno** |
| Righe scritte | **100.000/giorno** |
| Storage totale | **5 GB** |
| Database per account | **10** |
| Dimensione massima per database | **500 MB** |
| Time Travel | **7 giorni** |
| Query per invocazione Worker | **50** |
| Durata massima query | **30 s** |
| Risultato massimo | **50 MB** |
| Statement SQL massimo | **100 KB** |
| Colonne per tabella | **100** |

> Fonti: <https://developers.cloudflare.com/d1/platform/pricing/> (aggiornata il 30 ottobre 2026) e <https://developers.cloudflare.com/d1/platform/limits/> (aggiornata il 30 novembre 2026), consultate il 2026-12-14.

Il FAQ ufficiale promette:

> "Yes, the Workers Free plan will always include the ability to prototype and experiment with D1 for free."

ma avverte anche che, superati i limiti giornalieri, le query **falliscono con errore** e che, superato lo storage, bisogna **cancellare dati**. Le query da dashboard e CLI **conteggiano** come utilizzo.

> Fonte: <https://developers.cloudflare.com/d1/platform/pricing/>, consultato il 2026-12-14.

Questa promessa "always include" è in tensione con i termini generali che consentono a Cloudflare di terminare i Free Services a propria discrezione (§7): va citata come dichiarazione di prodotto, non come garanzia contrattuale.

### 3.3 Turnstile Free
| Voce | Free |
| --- | --- |
| Widget per account | **20** |
| Hostname per widget | **10** |
| Challenge (traffico/verifiche) | **illimitate** |
| Analytics | **7 giorni** |
| Cina | **no** |
| Ephemeral ID | **no** |
| Widget any-hostname | **no** |

> Fonte: <https://developers.cloudflare.com/turnstile/plans/>, aggiornata il 1 dicembre 2026, consultata il 2026-12-14.

Note ufficiali: "Free users are limited to 20 widgets per account" e "Turnstile can be used independently without requiring other Cloudflare services".

---

## 4. GitHub (piano Free)

### 4.1 Cosa include
> "With GitHub Free for personal accounts, you can work with unlimited collaborators on unlimited public repositories with a full feature set, and on unlimited private repositories with a limited feature set."

Il piano include **12 $/mese di compute** per Actions e cloud sandbox idonei, **500 MB** di Packages, **120 ore core** e **15 GB** di Codespaces, e GitHub Pages nei repository pubblici.

> Fonte: <https://docs.github.com/en/get-started/learning-about-github/githubs-plans>, consultato il 2026-12-14.

### 4.2 GitHub Actions sui repository pubblici
> "The following usage remains free independently and does not reduce the included compute usage: Standard GitHub-hosted runners in public repositories ... Self-hosted runners."

e ancora: "The use of standard GitHub-hosted runners is free: In public repositories; For GitHub Pages; For Dependabot." I **larger runner** sono invece a pagamento anche sui repo pubblici.

> Fonte: <https://docs.github.com/en/billing/concepts/product-billing/github-actions>, consultato il 2026-12-14.

Conseguenza: per un repo pubblico i minuti standard di Actions sono gratuiti; i 12 $ di compute incluso sono irrilevanti finché si usano solo runner standard.

### 4.3 Limiti del repository
| Voce | Valore |
| --- | --- |
| Dimensione consigliata su disco | **10 GB** |
| Larghezza directory | **3.000** |
| Profondità directory | **50** |
| Branch | **5.000** |
| Push | **2 GB** (applicato) |
| Singolo oggetto | **1 MB** consigliato, **100 MB** applicato (oltre: Git LFS) |
| Letture Git | **15/s per repo** (consigliato) |
| Push | **6/min per repo** |
| PR aperte contro lo stesso branch | **1.000** |

> Fonte: <https://docs.github.com/en/repositories/creating-and-managing-repositories/repository-limits>, consultato il 2026-12-14.

La stessa pagina avverte: "While following these guidelines can improve repository stability, it does not guarantee supportability."

### 4.4 Inattività e cancellazione
Nei Terms of Service **non è stata trovata alcuna clausola sull'inattività** dei repository pubblici (ricerca testuale su "inactiv": nessun risultato).

Alla cancellazione dell'account: "we will delete your full profile and the Content of your repositories within 90 days of cancellation or termination". Inoltre:

> "GitHub has the right to suspend or terminate your access to all'or any part of the Website at any time, with or without cause, with or without notice, effective immediately."

> Fonte: <https://docs.github.com/en/site-policy/github-terms/github-terms-of-service>, consultato il 2026-12-14.

Quindi: nessuna policy specifica di cancellazione per inattività è **reperita**; resta il potere discrezionale di sospensione/terminazione. Per un repo pubblico e attivo il rischio pratico è basso, ma non nullo.

---

## 5. Wikimedia Commons: condizioni di riuso

### 5.1 Regola generale
Ogni file ha la sua licenza, indicata nella pagina di descrizione:

> "The license that applies to an image or media file must be indicated clearly on the file description page using a copyright tag. All'information required by that license must be provided on the description page."

> Fonte: <https://commons.wikimedia.org/wiki/Commons:Licensing>, consultato il 2026-12-14.

Commons accetta solo licenze libere che consentano uso commerciale, opere derivate e validità perpetua/irrevocabile; l'attribuzione può essere richiesta, la ShareAlike può essere richiesta. Non sono ammesse licenze solo NC né fair use.

> Fonte: <https://commons.wikimedia.org/wiki/Commons:Licensing>, consultato il 2026-12-14.

La pagina di riuso riassume gli obblighi pratici:

- alcuni file richiedono l'attribuzione del **creatore originale**;
- alcuni richiedono l'**identificazione della licenza** (a volte con link o testo dei termini);
- alcuni richiedono che le **modifiche** siano distribuite con la stessa licenza;
- per il pubblico dominio l'attribuzione non è un obbligo legale stretto, ma è raccomandata per la provenienza;
- la Wikimedia Foundation **non fornisce garanzie** sullo stato copyright o sulla correttezza delle licenze.

> Fonte: <https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia>, consultato il 2026-12-14.

Passi operativi indicati da Commons: confermare che la licenza sia adatta; attribuire; indicare la licenza (link o copia); rispettare la ShareAlike se si crea un'opera derivata. La pagina avverte anche che chi ha caricato il file **potrebbe non essere** l'autore: va accreditato il creatore indicato nella pagina del file.

### 5.2 CC BY-SA 4.0
Sezione 3(a)(1): chi distribuisce il materiale (anche modificato) deve:

- mantenere l'identificazione del creatore e delle parti designate, l'avviso di copyright, l'avviso che rinvia alla licenza, l'avviso di esclusione delle garanzie e l'URI/link al materiale;
- "indicate if You modified the Licensed Material and retain an indication of any previous modifications";
- "indicate the Licensed Material is licensed under this Public License, and include the text of, or the URI or hyperlink to, this Public License".

La sezione 3(a)(2) ammette di soddisfare l'obbligo con "a URI or hyperlink to a resource that includes the required information". La 3(b) impone la ShareAlike: l'opera derivata va distribuita con la stessa licenza (o versione successiva con gli stessi elementi, o licenza compatibile BY-SA).

> Fonte: <https://creativecommons.org/licenses/by-sa/4.0/legalcode>, consultato il 2026-12-14.

### 5.3 CC BY-SA 3.0
Sezione 4(a): distribuire solo con questa licenza, includere copia o URI della licenza, mantenere intatti gli avvisi, non aggiungere termini ulteriori, non usare misure tecnologiche di protezione. Sezione 4(b): le opere derivate solo con la stessa licenza (o versione successiva con gli stessi elementi, o licenza dello stesso ordinamento). Sezione 4(c): mantenere gli avvisi di copyright e fornire (i) nome dell'autore/pseudonimo e/o parti designate, (ii) titolo se fornito, (iii) URI se ragionevolmente praticabile, (iv) per le opere derivate un credito che identifichi l'uso (es. "traduzione francese dell'opera di ..."). Il credito può essere realizzato "in any reasonable manner".

> Fonte: <https://creativecommons.org/licenses/by-sa/3.0/legalcode>, consultato il 2026-12-14.

### 5.4 CC0 1.0
La sezione 2 (Waiver) è una rinuncia totale: l'Affirmer "overtly, fully, permanently, irrevocably and unconditionally waives, abandons, and surrenders all ... Copyright and Related Rights", in tutto il mondo, per la durata massima, su qualsiasi supporto, "for any purpose whatsoever, including without limitation commercial".

**Non c'è alcun obbligo di attribuzione.** Il preambolo incoraggia comunque a rispettare le richieste dell'autore di segnalare le modifiche ("Although not required by our licenses"). Nessuna garanzia: materiale fornito "AS-IS".

> Fonte: <https://creativecommons.org/publicdomain/zero/1.0/legalcode>, consultato il 2026-12-14.

### 5.5 Schema pratico per le nostre foto
| Licenza | Attribuzione | Link licenza | Modifiche | ShareAlike |
| --- | --- | --- | --- | --- |
| CC BY-SA 4.0 | sì (autore + parti designate + avvisi) | sì | sì, indicare | sì sulle opere derivate |
| CC BY-SA 3.0 | sì (autore, titolo, URI) | sì | sì (credito per adattamenti) | sì sulle opere derivate |
| CC0 1.0 | no (raccomandata) | no | no | no |
| Pubblico dominio | no (raccomandata) | no | no | no |

Restano possibili **diritti di personalità, marchi e diritti morali**, indipendenti dal copyright e variabili per giurisdizione; Commons invita a verificarli e ricorda che la WMF non dà consulenza legale.

> Fonte: <https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia>, consultato il 2026-12-14.

---

## 6. Sottodomini gratuiti `pages.dev` e `workers.dev`

### 6.1 `pages.dev`
Alla creazione del progetto, il sito viene servito automaticamente su un sottodominio:

> "Your project will be served at `<PROJECT_NAME>.pages.dev` (or your project name plus a few random characters if your project name is already taken)."

e, per la produzione: "Your production deployment will be available at `<PROJECT_NAME>.pages.dev`". Ogni branch ottiene un alias `<BRANCH_NAME>.<PROJECT_NAME>.pages.dev`.

> Fonte: <https://developers.cloudflare.com/pages/get-started/direct-upload/>, consultato il 2026-12-14.

Il sottodominio è quindi **generato al primo deployment** e non richiede acquisto: la pagina parla di "`<project>.pages.dev` site automatically generated on your first Pages deployment" (<https://developers.cloudflare.com/pages/how-to/redirect-to-custom-domain/>, consultato il 2026-12-14).

### 6.2 `workers.dev`
> "Cloudflare Workers accounts come with a `workers.dev` subdomain that is configurable in the Cloudflare dashboard."

Ma attenzione:

> "Your `workers.dev` subdomain is treated as a Free website and is intended for personal or hobby projects that aren't business-critical."

> Fonte: <https://developers.cloudflare.com/workers/configuration/routing/workers-dev/>, consultato il 2026-12-14.

Cloudflare raccomanda di eseguire i Worker di produzione su una route o su un dominio custom, non su `workers.dev`.

### 6.3 Conclusione
**Sì: entrambi i sottodomini sono inclusi gratuitamente e non serve comprare un dominio.** Il dominio custom è opzionale (fino a 100 per progetto su Pages). Va però detto che `workers.dev` è esplicitamente etichettato come "Free website" per progetti personali/hobby non business-critical: è un altro motivo per non promettere disponibilità professionale.

---

## 7. "Gratis" non significa "per sempre"

### 7.1 Cloudflare: Free Services terminabili a discrezione
Contratto self-serve (in vigore; una versione aggiornata entra in vigore il **15 gennaio 2027**):

> "We may offer free or trial versions of the Services ('Free Services') from time to time. With respect to each such Free Service, we will make each such Free Service available to you free of charge until the earlier of (a) the end of the free trial period (if applicable) ...; (b) the start date of your Subscription Term for the Paid Services version of such Free Service; or (c) termination of the Free Service by Cloudflare in our sole discretion."

e:

> "We will have no liability for any harm or damage arising out of or in connection with any Free Services."

**Prezzi modificabili** (clausola 4.2):

> "We reserve the right to change the fees that we charge for the Service, at any time in our sole discretion, provided that we give you at least thirty (30) days' prior notice of such changes."

**Terminazione** (clausola 8): Cloudflare può terminare o sospendere l'accesso in qualsiasi momento, con o senza preavviso, per qualsiasi motivo; può "modify or discontinue the Service, or any part thereof, at any time and without notice".

> Fonti: <https://www.cloudflare.com/terms/> e <https://www.cloudflare.com/terms-update/> (versione efficace dal 15 gennaio 2027), consultate il 2026-12-14.

**Nessuna clausola specifica sull'inattività** è stata trovata (ricerca testuale su "inactiv": nessun risultato in entrambe le versioni). La cancellazione per inattività non è quindi **reperita**; il potere discrezionale di terminazione la rende comunque possibile in teoria.

### 7.2 OpenFreeMap
Come visto al §1.6: il servizio può essere interrotto "at any time without notice" e i termini possono cambiare in qualsiasi momento. Nessuno SLA.

### 7.3 GitHub
Come visto al §4.4: nessuna clausola di inattività, ma sospensione/terminazione discrezionale "at any time, with or without cause".

### 7.4 Wikimedia Commons
Le licenze sono **irrevocabili**, quindi il riuso conforme resta lecito anche se il file venisse cancellato da Commons. Cambia però la disponibilità della fonte: non va promesso che l'URL della foto resti raggiungibile per sempre. Il sito consiglia il download e sconsiglia l'hotlinking.

> Fonte: <https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia>, consultato il 2026-12-14.

---

## 8. Licenze del software usato dalla mappa

Verifica eseguita il **2026-12-15** sui pacchetti effettivamente installati (`node_modules/<pkg>/package.json` e file di licenza) e, per ogni licenza, sulla pagina ufficiale del progetto. Non è una consulenza legale.

| Componente | Versione installata | Licenza | File locale | Fonte ufficiale (consultata il 2026-12-15) |
| --- | --- | --- | --- | --- |
| **MapLibre GL JS** | 6.22.0 | **BSD-3-Clause** | `node_modules/maplibre-gl/LICENSE.txt` | <https://raw.githubusercontent.com/maplibre/maplibre-gl-js/main/LICENSE.txt> |
| **React**, **React DOM** | 19.3.1 | **MIT** | `LICENSE` | <https://raw.githubusercontent.com/facebook/react/main/LICENSE> |
| **Vite** | 8.4.3 | **MIT** | `LICENSE.md` | <https://raw.githubusercontent.com/vitejs/vite/main/LICENSE> |
| **@vitejs/plugin-react** | 6.3.1 | **MIT** | `LICENSE` | — |
| **vite-plugin-pwa** | 2.0.0 | **MIT** | `LICENSE` | <https://raw.githubusercontent.com/vite-pwa/vite-plugin-pwa/main/LICENSE> |
| **Workbox** (`workbox-build`, `workbox-window`) | 7.4.1 | **MIT** | `LICENSE` | <https://raw.githubusercontent.com/GoogleChrome/workbox/main/LICENSE> |
| **TypeScript** | 7.0.2 | **Apache-2.0** | `LICENSE` | — |
| **Inter** (font, da 18/12/2026) | variabile 100–900, subset latino | **SIL OFL 1.1** | `public/fonts/OFL-Inter.txt` | <https://raw.githubusercontent.com/rsms/inter/master/LICENSE.txt> |
| **Instrument Serif** (font, da 18/12/2026) | 400 normale e corsivo, subset latino | **SIL OFL 1.1** | `public/fonts/OFL-InstrumentSerif.txt` | <https://raw.githubusercontent.com/google/fonts/main/ofl/instrumentserif/OFL.txt> |
| **Codice del progetto** | — | **MIT** (campo `license` di `package.json`) | `LICENSE` (presente dal 15/12/2026) | — |

Nella colonna *Fonte ufficiale*, il trattino significa che la licenza è stata verificata solo sul pacchetto installato in locale (file di licenza), non ricontrollata sulla pagina del progetto.

Note di contesto: Workbox è una dipendenza di build di `vite-plugin-pwa` (il service worker viene generato in fase di build); TypeScript è una devDependency e non finisce nel bundle distribuito; React e Vite sono bundlati e minificati nei file serviti.

### 8.1 Cosa obbligano, in pratica

MIT e BSD-3-Clause sono licenze permissive: consentono uso commerciale, modifica e ridistribuzione **a condizione di conservare l'avviso di copyright e il testo della licenza**. La BSD-3-Clause aggiunge il divieto di usare i nomi dei titolari del copyright per promuovere il prodotto. Apache-2.0 richiede di riportare l'eventuale file `NOTICE`. Nessuna di queste licenze è copyleft: il progetto può restare MIT.

### 8.2 Stato attuale del bundle (verifica del 2026-12-18)

Nel bundle costruito (`dist/assets/index-*.js`) la ricerca testuale di `BSD-3-Clause`, della riga di copyright di MapLibre e delle notice MIT **non trova nulla**: la minificazione rimuove i commenti. La licenza non cambia e l'obbligo di riportare le notice è assolto **fuori dal bundle**, con il file statico `THIRD_PARTY_NOTICES.txt` (49 pacchetti, testi letti da `node_modules`, font OFL, dati OSM/OpenMapTiles/OpenFreeMap, foto Wikimedia), servito a `/THIRD_PARTY_NOTICES.txt`, linkato in Info → Note legali e incluso nel precache del service worker. Il file `LICENSE` del progetto è presente (MIT, 15/12/2026), i font hanno i testi OFL in `public/fonts/` e `npm run notices:check` verifica in CI e nel preflight che le notice siano allineate. La soluzione adottata è la (2) dell'elenco seguente:

1. una pagina o route “Licenze” con il testo delle licenze di terze parti, collegata dal footer; oppure
2. un file statico `THIRD_PARTY_NOTICES.txt` servito da `dist/` e linkato dalla UI. **Adottata.**

### 8.3 MapLibre non è i dati

MapLibre GL JS è solo il motore di rendering: la licenza BSD-3-Clause non concede alcun diritto sui dati o sullo stile. Valgono i termini OpenFreeMap (§1) e l'attribuzione OSM. Stessa distinzione per le foto: la licenza del codice non copre le immagini (§5).

### 8.4 Cosa manca nel repository (aggiornato al 2026-12-18)

- ~~file `LICENSE` nella radice~~ → presente dal 15/12/2026 (MIT, «Ferrara Study Map contributors»);
- ~~pagina o file delle notice di terze parti~~ → `THIRD_PARTY_NOTICES.txt` + copia in `public/` (49 pacchetti), linkato in Info → Note legali, servito a `/THIRD_PARTY_NOTICES.txt` e incluso nel precache; i font OFL restano coperti dai file in `public/fonts/`;
- ~~nessun controllo automatico~~ → `npm run notices:check` verifica l'allineamento delle notice in CI e nel `deploy:preflight`.

Queste voci sono chiuse: resta la verifica post-deploy del link in Info → Note legali (§6 di `docs/PUBLICATION.md`).

---

## 9. Cosa succede se un servizio cambia o chiude

Nessuna migrazione è automatica: la sequenza è **verifica delle fonti → decisione del MASTER → modifica di codice/configurazione → nuova verifica**. Le stime di tempo sono indicative e non impegnative.

| Scenario | Cosa si rompe subito | Reazione prevista | Tempo indicativo | Chi decide |
| --- | --- | --- | --- | --- |
| OpenFreeMap cambia termini, introduce chiavi o chiude | mappa non caricabile (tile/stile) | passare a self-host (§1.6) o a un provider compatibile con MapLibre; aggiornare `liberty-style.json` e le URL di cache | giorni | MASTER |
| Pages cambia piano/limiti o viene dismesso | nuove build e hosting statico | pubblicare `dist/` su un altro host statico; il sottodominio `*.pages.dev` non è trasferibile | ore/giorni | MASTER |
| Workers: quota giornaliera esaurita o piano cambiato | `/api/*` (form, voti) | lo statico resta servito; messaggio di errore lato client; ridurre le chiamate o spostare su altro runtime | ore | MASTER |
| D1: quote, prezzi o Time Travel cambiano | persistenza (voti, segnalazioni) | export (`wrangler d1 export`) e migrazione; oppure ritorno a contenuti statici | ore | MASTER |
| Turnstile: limiti o prezzo cambiano | verifica anti-bot sui form | riusare o ridurre i widget; valutare un'alternativa (§10.4) | giorni | MASTER |
| GitHub sospende o chiude il repository | sorgenti pubblici, issue | mirror locale o pubblicazione altrove; il codice resta nostro | ore | MASTER |
| Una foto di Commons viene cancellata | un'immagine | copia locale già salvata (se la licenza lo consente) o sostituzione | ore | redattore |

### 9.1 Segnali da controllare ogni 3 mesi

Checklist minima: <https://developers.cloudflare.com/pages/platform/limits/>, <https://developers.cloudflare.com/workers/platform/limits/>, <https://developers.cloudflare.com/d1/platform/pricing/>, <https://developers.cloudflare.com/d1/platform/limits/>, <https://developers.cloudflare.com/turnstile/plans/>, <https://openfreemap.org/tos/>, <https://www.cloudflare.com/terms/>, i Terms of Service di GitHub. Per ogni controllo annotare data, URL e cosa è cambiato, poi aggiornare questo documento. **Il controllo periodico non rende i limiti garantiti: riduce solo il tempo di reazione.**

---

## 10. Alternative gratuite: cosa è verificato e cosa no

Avvertenza: solo le voci marcate come verificate hanno una fonte controllata; tutte le altre sono **da verificare** e non contengono numeri inventati. Non sono state provate.

### 10.1 Tile della mappa

- **Self-hosting OpenFreeMap** — verificato al §1.6 (Planetiler, planet ~170 GB, requisiti hardware e storage). Attenzione: “gratuito” riguarda software e licenza, non l'infrastruttura: servono disco, RAM e banda.
- **Download settimanali del planet** (Btrfs, MBTiles, PMTiles) — verificati nella pagina ufficiale.
- **Altri provider di tile vettoriali** — **da verificare** caso per caso: chiave API, limiti, licenza dei dati, possibilità di cache/offline, compatibilità con lo stile MapLibre.

### 10.2 Hosting statico

- **Cloudflare Workers con asset statici** — verificato al §3.1: 20.000 file e 25 MiB per file sul piano Free. È la stessa piattaforma che la documentazione Pages ora suggerisce per i nuovi progetti (§2.5).
- **Qualsiasi host statico** (GitHub Pages, Netlify, Vercel, hosting classico) — **da verificare**: limiti, fallback SPA, header, scope del service worker, dominio, licenza d'uso. La PWA è fatta di file statici, quindi il trasloco è tecnicamente semplice ma va provato.
- **Server Node locale** (`npm run serve`) — verificato nel codice, ma richiede una macchina accesa: non è una soluzione di pubblicazione.

### 10.3 Persistenza e API

- **Export D1 → SQLite** — il database è SQLite: un export periodico (`wrangler d1 export`) permette di rientrare in un file e ripartire altrove. Il Time Travel Free copre 7 giorni (§3.2).
- **Workers KV** — il piano Free include “limited usage of Workers, Pages Functions, Workers KV and Hyperdrive” (§3.1), ma i limiti numerici **non sono stati reperiti** in questa sede: **da verificare**.
- **Postgres gestito gratuito** (Neon, Supabase, ecc.) — **da verificare**: limiti, policy di inattività, GDPR, lock-in.
- **Ridurre il dinamico** — la soluzione più robusta: contenuti in JSON generato in build e D1 solo per i form. Vale a prescindere dal provider.

### 10.4 Anti-abuso

- **Turnstile Free** — verificato (§3.3).
- **hCaptcha / reCAPTCHA** — **da verificare**: piani, privacy, accessibilità, dipendenza dal fornitore.
- **Rate limit** — oggi `server/index.ts` usa una `Map` in memoria; su runtime serverless la memoria non è condivisa tra istanze, quindi lo stesso schema non basta. Serve uno storage condiviso (D1, KV, Durable Objects) o un limite per IP a monte: **da progettare**.

## Rischi e mitigazioni

| Rischio | Probabilità | Impatto | Mitigazione |
| --- | --- | --- | --- |
| OpenFreeMap chiude o cambia termini | media | mappa non caricabile | tenere lo stile in locale; poter passare a self-hosting (Planetiler/OpenFreeMap, §1.6) o a un altro provider; l'attribuzione è già corretta |
| OpenFreeMap introduce limiti/API key | media | blocchi o costi | monitorare i termini; cache CDN; fallback self-hosted |
| Quota Workers 100.000 richieste/giorno esaurita | bassa/media | form/API non funzionanti | servire tutto lo statico da Pages (gratuito e illimitato); cache; D1 solo dove indispensabile; messaggio di errore graceful |
| Quota D1 (5 M righe lette, 100.000 scritte, 5 GB) | bassa | scritture fallite | DB piccolo, batch di scritture, cache delle letture, export periodico |
| Turnstile: 20 widget / 10 hostname | bassa | impossibile aggiungere form | riusare un widget per più form sullo stesso hostname |
| GitHub sospende/termina o repo troppo grande | bassa | perdita del repo remoto | mirror locale; repo leggero (niente binari pesanti); build locale |
| Cancellazione account GitHub | bassa | perdita contenuti entro 90 giorni | mirror locale e backup |
| Foto Commons cancellate o licenza diversa dal previsto | media | buco visivo/legale | salvare metadati (autore, URL, licenza, data) per ogni foto; preferire CC0/PD; conservare copia locale se la licenza lo consente |
| Foto CC BY-SA modificate senza ShareAlike | media | violazione di licenza | se si ritaglia/ridimensiona in modo sostanziale, indicare "modificato" e rilasciare l'adattamento con la stessa licenza, oppure usare solo CC0/PD |
| Cambio prezzi/piano Cloudflare | bassa | costi improvvisi | i 30 giorni di preavviso (4.2) permettono di migrare; architettura statica portabile |
| Terminazione dei Free Services | bassa | perdita hosting | export dei sorgenti e dei dati; deploy statico su qualsiasi host; documentare la procedura |
| Inattività | non quantificata | cancellazione | **non reperita** una policy specifica; per prudenza, un check periodico o una nota manutentiva |

### Dettaglio sulle mitigazioni principali

1. **Tile provider**: il punto critico è la mappa. Lo stile Liberty è già copiato in `research/liberty-style.json`; in caso di cessazione si può passare a un self-host (costo e requisiti al §1.6) o a un provider alternativo. Non serve riscrivere l'app: MapLibre accetta qualsiasi stile compatibile.
2. **Quota Workers**: la PWA è pensata static-first. Se le funzioni superano la quota, le richieste falliscono ma gli asset statici continuano a essere serviti gratuitamente e illimitatamente. Va previsto un fallback lato client per i form (messaggio "servizio temporaneamente non disponibile") e, se possibile, cache delle risposte.
3. **D1**: usare D1 solo per ciò che è davvero dinamico; tutto il resto in JSON statico. Esportare periodicamente il DB (`wrangler d1 export`) per non dipendere dal Time Travel di 7 giorni.
4. **GitHub**: il repository pubblico è la fonte, ma va tenuto un mirror locale. Evitare file > 100 MB e push > 2 GB. Le build possono girare in locale: non dipendere da Actions.
5. **Commons**: per ogni foto salvare in un JSON: titolo del file, URL della pagina, autore, licenza, URL della licenza, data di consultazione, eventuale nota "modificato". Preferire CC0/PD quando possibile; per le CC BY-SA, se si modificano, rispettare la ShareAlike.
6. **Inattività**: non esiste una policy Cloudflare/GitHub reperita che cancelli per inattività, ma i termini generali consentono la terminazione. Un test periodico (es. una volta al mese) e un export dei dati riducono il rischio.

---

## Cosa NON possiamo promettere all'utente

1. **Nessuna gratuità perpetua.** Cloudflare può terminare i Free Services a sua discrezione e cambiare i prezzi con 30 giorni di preavviso; OpenFreeMap può chiudere senza preavviso; GitHub può sospendere o terminare l'accesso. Non scrivere "gratis per sempre".
2. **Nessuna garanzia di disponibilità (SLA).** Nessuno dei servizi usati offre un SLA sul piano gratuito. Non promettere uptime, né "sempre online".
3. **Nessuna garanzia che i limiti attuali restino.** I numeri (100.000 richieste/giorno, 5 GB D1, 500 build/mese, 20 widget Turnstile, ecc.) sono quelli pubblicati al 2026-12-14 e possono cambiare.
4. **Nessuna garanzia di conservazione dei dati.** D1 conserva il Time Travel 7 giorni; GitHub cancella i contenuti entro 90 giorni dalla cancellazione; i deployment Pages scadono dopo 30 giorni (restano i 100 più recenti).
5. **Nessuna garanzia che le foto restino su Commons.** Le licenze sono irrevocabili, ma il file può essere cancellato: non promettere URL stabili delle immagini. Meglio copia locale ove la licenza lo consente.
6. **Nessuna garanzia di correttezza legale delle licenze Commons.** La WMF dichiara di non fornire garanzie sullo stato copyright; la verifica caso per caso resta nostra.
7. **Nessun uso del logo/identità Cloudflare come endorsement**, e nessuna indicazione che il progetto sia "ufficiale" o sponsorizzato.
8. **Nessuna consulenza legale.** Questo documento è una raccolta di fonti, non un parere legale.
9. **Nessuna garanzia che le notice restino allineate da sole.** Le notice di terze parti (BSD-3-Clause di MapLibre, MIT di React/Vite/Workbox) sono incluse in `THIRD_PARTY_NOTICES.txt` (§8.2 e Aggiornamento 18/12/2026), linkate in Info → Note legali e verificate da `notices:check` in CI e nel preflight; vanno rigenerate a ogni cambio di dipendenze.

---

## URL consultati (2026-12-14; integrazioni 2026-12-15)

### OpenFreeMap
- <https://openfreemap.org/>
- <https://openfreemap.org/tos/>
- <https://openfreemap.org/privacy/>
- <https://openfreemap.org/blog/>
- <https://raw.githubusercontent.com/hyperknot/openfreemap/main/README.md>
- <https://raw.githubusercontent.com/hyperknot/openfreemap/main/LICENSE.md>
- <https://raw.githubusercontent.com/hyperknot/openfreemap/main/docs/self_hosting.md>

### Cloudflare
- <https://developers.cloudflare.com/pages/platform/limits/> (agg. 28 nov 2026)
- <https://developers.cloudflare.com/pages/functions/pricing/> (agg. 3 dic 2026)
- <https://developers.cloudflare.com/pages/get-started/>
- <https://developers.cloudflare.com/pages/get-started/direct-upload/>
- <https://developers.cloudflare.com/pages/how-to/redirect-to-custom-domain/>
- <https://developers.cloudflare.com/pages/configuration/custom-domains/>
- <https://developers.cloudflare.com/workers/platform/limits/> (agg. 25 nov 2026)
- <https://developers.cloudflare.com/workers/platform/pricing/> (agg. 8 dic 2026)
- <https://developers.cloudflare.com/workers/configuration/routing/workers-dev/>
- <https://developers.cloudflare.com/d1/platform/pricing/> (agg. 30 ott 2026)
- <https://developers.cloudflare.com/d1/platform/limits/> (agg. 30 nov 2026)
- <https://developers.cloudflare.com/turnstile/plans/> (agg. 1 dic 2026)
- <https://www.cloudflare.com/terms/>
- <https://www.cloudflare.com/terms-update/> (efficace dal 15 gen 2027)

### GitHub
- <https://docs.github.com/en/get-started/learning-about-github/githubs-plans>
- <https://docs.github.com/en/billing/concepts/product-billing/github-actions>
- <https://docs.github.com/en/repositories/creating-and-managing-repositories/repository-limits>
- <https://docs.github.com/en/site-policy/github-terms/github-terms-of-service>

### Wikimedia Commons e licenze
- <https://commons.wikimedia.org/wiki/Commons:Licensing>
- <https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia>
- <https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia/licenses>
- <https://creativecommons.org/licenses/by-sa/4.0/legalcode>
- <https://creativecommons.org/licenses/by-sa/3.0/legalcode>
- <https://creativecommons.org/publicdomain/zero/1.0/legalcode>

### Licenze del software (2026-12-15)
- <https://raw.githubusercontent.com/maplibre/maplibre-gl-js/main/LICENSE.txt> (BSD-3-Clause, verificata anche in `node_modules/maplibre-gl/LICENSE.txt`)
- <https://raw.githubusercontent.com/facebook/react/main/LICENSE> (MIT)
- <https://raw.githubusercontent.com/vitejs/vite/main/LICENSE> (MIT; nel pacchetto il file è `LICENSE.md`)
- <https://raw.githubusercontent.com/vite-pwa/vite-plugin-pwa/main/LICENSE> (MIT)
- <https://raw.githubusercontent.com/GoogleChrome/workbox/main/LICENSE> (MIT)
- Verifica locale dei campi `license` e dei file di licenza dei pacchetti installati (`maplibre-gl`, `react`, `react-dom`, `vite`, `vite-plugin-pwa`, `workbox-build`, `workbox-window`, `@vitejs/plugin-react`, `typescript`).

---

*Documento redatto il 2026-12-14 e integrato il 2026-12-15. Le fonti sono state lette integralmente o nella versione Markdown ufficiale; le citazioni sono testuali e racchiuse tra virgolette. In caso di modifica dei termini da parte dei fornitori, fa fede la versione online.*


---

## Aggiornamento 18/12/2026 — stato di attuazione

- **Notice di terze parti (G5)**: implementate in `THIRD_PARTY_NOTICES.txt` (49 pacchetti con testi di licenza letti da `node_modules`, font OFL, dati OSM/OpenMapTiles/OpenFreeMap, foto Wikimedia), generate da `scripts/build-third-party-notices.mjs` (`npm run notices`), servite a `/THIRD_PARTY_NOTICES.txt` e linkate in Info → Note legali.
- **Turnstile (G8)**: implementato lato server (`functions/_lib/core.ts`: `siteverify` con `TURNSTILE_SECRET_KEY`, rifiuto di token mancanti/non validi, 503 se non raggiungibile) e lato client (widget in `ReportForm` solo con `VITE_TURNSTILE_SITE_KEY`, tema auto). Provato con le chiavi di test Cloudflare; in produzione va creato il widget sul dominio `*.pages.dev`. I limiti Free di Turnstile (20 widget, 10 hostname, analytics 7 giorni) restano quelli verificati al 14/12/2026.
- **Rate limit distribuito (G9)**: tabella D1 `rate_events` con finestra scorrevole (40/ora voti, 6/ora segnalazioni, 10/15 min admin); non è più una `Map` in memoria.
- **Retention (G10)**: 180 giorni su segnalazioni e registro admin, 24 ore sugli eventi di rate limit, contatto facoltativo azzerato alla moderazione.
- **Hardening (revisione 13)**: rate limit admin 10/15 min su tutte le rotte (SEC-01), `ADMIN_TOKEN` ≥ 24 caratteri, quota segnalazioni dopo validazione/Turnstile (SEC-04), cache `_headers` (SEC-06), header di sicurezza anche su `/api/*` (SEC-07); `npm run publish` orchestra il deploy (`docs/PUBLISH_RUNBOOK.md`; `publish:dry` ok senza auth, `publish:verify` locale 21 PASS / 7 SKIP).
- **Backend (G6–G7)**: Pages Functions + D1 in `functions/` e `migrations/0001_init.sql`; `npm run test:worker` → **50/50** su `wrangler pages dev` + D1 locale; `npm run publish:check`/`publish:dry` ok senza auth; `publish:verify` locale 21 PASS / 7 SKIP. Nessun deploy reale, nessun database remoto, nessun token Cloudflare creato; il repository GitHub pubblico è già popolato (manca solo l'autorizzazione Cloudflare): i numeri dei piani Free restano quelli documentati sopra e vanno riverificati al momento della creazione dell'account.
