import { dataset } from "../data/dataset";
import { formatDateLong, formatInteger } from "../lib/format";
import { StatusPill } from "../components/StatusPill";
import { BrandMark, CameraIcon, CheckIcon, ClockIcon, InfoIcon, LockIcon, MapIcon } from "../components/icons";

const STATUS_HELP: { kind: "open" | "closing-soon" | "closed" | "unknown" | "expired"; text: string }[] = [
  { kind: "open", text: "La sede è aperta adesso secondo gli orari pubblicati." },
  { kind: "closing-soon", text: "Mancano meno di 30 minuti alla chiusura." },
  { kind: "closed", text: "Fuori orario oppure chiusa oggi; è indicata la prossima apertura se nota." },
  { kind: "unknown", text: "La fonte ufficiale non documenta l'orario per oggi (per esempio nei giorni festivi)." },
  { kind: "expired", text: "Il periodo di validità degli orari pubblicati è terminato: i dati vanno riverificati." },
];

export function InfoPage({
  themeMode,
  onThemeMode,
  resolvedTheme,
}: {
  themeMode: "auto" | "light" | "dark";
  onThemeMode: (mode: "auto" | "light" | "dark") => void;
  resolvedTheme: "light" | "dark";
}) {
  const meta = dataset.meta;
  return (
    <div className="info-page">
      <div className="info-head">
        <BrandMark size={52} />
        <div>
          <h1>Ferrara Study Map</h1>
          <p className="small muted">Mappa delle sale studio e delle biblioteche universitarie di Ferrara</p>
        </div>
      </div>

      <div className="info-grid">
        <section className="info-card">
          <h2 className="section-title">Che cos&apos;è</h2>
          <p className="small">
            Ferrara Study Map raccoglie in un&apos;unica mappa {meta.venueCount} luoghi dove studiare a Ferrara — biblioteche, dipartimenti,
            poli didattici e sedi esterne — con {formatInteger(meta.seatCount)} postazioni censite, gli orari pubblicati dagli enti e lo
            stato di apertura calcolato in tempo reale sul fuso orario di Roma.
          </p>
          <p className="small">
            È un progetto indipendente, senza pubblicità e senza tracciamento. Non è un servizio ufficiale dell&apos;Università degli Studi di
            Ferrara: in caso di difformità valgono sempre le comunicazioni ufficiali.
          </p>
        </section>

        <section className="info-card">
          <h2 className="section-title">Come si leggono gli stati</h2>
          <ul className="stack" style={{ marginTop: 4 }}>
            {STATUS_HELP.map((item) => (
              <li key={item.kind} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                <StatusPill status={{ kind: item.kind, label: "", detail: "", closesAt: null, opensAt: null, note: null, source: "weekly", ranges: [] }} short />
                <span className="tiny muted" style={{ flex: 1 }}>{item.text}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="info-card">
          <h2 className="section-title">Da dove vengono i dati</h2>
          <p className="small">
            Orari, sale, posti e servizi sono trascritti dalle pagine pubbliche degli enti, consultate il {formatDateLong(meta.generatedAt.slice(0, 10))}.
            Ogni scheda elenca le fonti usate e la data di consultazione. Quando una fonte non documenta un&apos;informazione, la scheda scrive
            «Non indicato» invece di dedurla o inventarla.
          </p>
          <ul className="stack" style={{ marginTop: 8 }}>
            {meta.primarySources.map((source) => (
              <li key={source.url} className="small">
                <a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a>
              </li>
            ))}
            <li className="small">
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap — dati cartografici</a>
            </li>
            <li className="small">
              <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles — dati derivati da OpenStreetMap</a>
            </li>
            <li className="small">
              <a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap — tessere vettoriali e stili</a>
            </li>
            <li className="small">
              <a href="https://commons.wikimedia.org/" target="_blank" rel="noopener noreferrer">Wikimedia Commons — fotografie e licenze</a>
            </li>
          </ul>
          <p className="tiny muted" style={{ marginTop: 8 }}>{meta.disclaimer}</p>
        </section>

        <section className="info-card">
          <h2 className="section-title">Mappa e vista 3D</h2>
          <p className="small">
            La mappa usa dati vettoriali OpenStreetMap distribuiti da OpenFreeMap, senza chiavi né tracciamento. Il pulsante con l&apos;icona a strati,
            accanto ai controlli della mappa, attiva la vista 3D: gli edifici vengono estrusi con le altezze indicate dai dati cartografici e la camera
            si inclina; premendolo di nuovo si torna in pianta. La vista 3D si attiva solo da un livello di zoom in cui gli edifici sono disponibili.
            Per ruotare: due dita sul touch, Ctrl + trascina (o tasto destro) con il mouse, Maiusc + frecce da tastiera. Gli edifici hanno
            un&apos;altezza e un colore legati ai dati e alla luce del tema. In 3D compaiono anche i <strong>monumenti modellati in 3D</strong> con Blender da footprint e altezze OpenStreetMap: Castello Estense (con le quattro torri e il fossato), Cattedrale di San Giorgio, Palazzo dei Diamanti, Palazzo della Ragione e Palazzo Municipale.
          </p>
          <p className="small">
            Con «riduci il movimento» attivo la camera si sposta senza animazione. Se le tessere non sono raggiungibili, o se lo stile non si carica,
            compare un avviso con il pulsante «Riprova»: elenco e schede restano utilizzabili. Le etichette dipendono dai glifi di OpenFreeMap: senza di
            essi la mappa resta leggibile ma senza nomi.
          </p>
        </section>

        <section className="info-card">
          <h2 className="section-title">Aspetto</h2>
          <p className="small">
            L&apos;interfaccia e la mappa seguono il tema chiaro o scuro del dispositivo e cambiano con esso. Puoi anche forzare una modalità:
            la scelta resta memorizzata solo in questo browser.
          </p>
          <div className="theme-choices" role="group" aria-label="Tema dell'interfaccia">
            <button type="button" className="chip" aria-pressed={themeMode === "auto"} onClick={() => onThemeMode("auto")}>Automatico</button>
            <button type="button" className="chip" aria-pressed={themeMode === "light"} onClick={() => onThemeMode("light")}>Chiaro</button>
            <button type="button" className="chip" aria-pressed={themeMode === "dark"} onClick={() => onThemeMode("dark")}>Scuro</button>
          </div>
          <p className="tiny muted" style={{ marginTop: 8 }} aria-live="polite">
            {themeMode === "auto"
              ? "Tema automatico: ora " + (resolvedTheme === "dark" ? "scuro" : "chiaro") + ", segue il dispositivo."
              : "Tema forzato: " + (resolvedTheme === "dark" ? "scuro" : "chiaro") + ". Con «Automatico» torna a seguire il dispositivo."}
          </p>
        </section>

        <section className="info-card">
          <h2 className="section-title">Installazione sul telefono</h2>
          <div style={{ display: "flex", gap: 8, alignItems: "flex-start", marginTop: 4 }}>
            <LockIcon size={17} />
            <div>
              <p className="small"><strong>iPhone (Safari):</strong> tocca «Condividi», poi «Aggiungi alla schermata Home».</p>
              <p className="small"><strong>Android (Chrome):</strong> menu ⋮, poi «Installa app» o «Aggiungi alla schermata Home».</p>
              <p className="small"><strong>Computer:</strong> nella barra degli indirizzi compare l&apos;icona di installazione.</p>
            </div>
          </div>
          <p className="tiny muted" style={{ marginTop: 8 }}>
            L&apos;app funziona anche senza rete per le schede già visitate e per l&apos;interfaccia; la mappa richiede una connessione per caricare
            le tessere non ancora in cache. Non viene scaricata offline l&apos;intera mappa di Ferrara.
          </p>
        </section>

        <section className="info-card">
          <h2 className="section-title">Privacy</h2>
          <p className="small">
            Non usiamo cookie di profilazione e non condividiamo dati con terze parti per finalità pubblicitarie. Il voto è anonimo: conserviamo solo
            un hash tecnico del dispositivo (irreversibile, con sale) per impedire voti duplicati e permetterti di modificare il tuo voto; i voti restano
            finché la sede è pubblicata. Per limitare gli abusi conserviamo per 24 ore un hash dell&apos;indirizzo IP (mai l&apos;IP in chiaro) e, per le
            segnalazioni, un hash dell&apos;IP per 180 giorni. Le segnalazioni sono conservate per 180 giorni; il contatto facoltativo viene cancellato
            quando la segnalazione viene chiusa e nulla viene pubblicato in automatico. Il pannello di amministrazione usa un cookie tecnico
            (fsm_admin), necessario alla sessione e senza finalità di tracciamento.
          </p>
          <p className="small">
            L&apos;app è ospitata su Cloudflare Pages e, quando attiva, usa la verifica anti-spam Turnstile: Cloudflare e il servizio Turnstile ricevono
            la richiesta e l&apos;indirizzo IP in chiaro, come per qualsiasi sito ospitato, per sicurezza e protezione dagli abusi; il database
            dell&apos;app conserva solo hash con sale, non indirizzi IP. La mappa carica tessere e stili da OpenFreeMap: il fornitore riceve la richiesta,
            come qualsiasi sito web contattato.
          </p>
          <p className="small">
            Titolare del trattamento e contatti per i diritti (accesso, rettifica, cancellazione): il gestore del progetto, tramite le issue pubbliche del
            repository <a href="https://github.com/20eurosono20euro/AULFER/issues" target="_blank" rel="noopener noreferrer">github.com/20eurosono20euro/AULFER</a>.
          </p>
        </section>

        <section className="info-card">
          <h2 className="section-title">Accessibilità</h2>
          <p className="small">
            L&apos;interfaccia usa dimensioni dei bersagli tattili di almeno 44 px per tutti i controlli, compresi lo zoom della mappa e la cancellazione
            della ricerca; i tre link del credito dati sono link testuali inline (esenti dalla soglia dei 44 px ai sensi di WCAG 2.5.8) con focus visibile;
            contrasti conformi alle linee guida WCAG 2.2 AA per il testo; etichette ARIA in italiano; focus visibile su ogni controllo; rispetto di
            «riduci il movimento» e nessun testo informativo lungo in maiuscolo (solo titoli di sezione ed etichette brevi). Le informazioni
            sull&apos;accessibilità fisica delle sedi sono quelle dichiarate dagli enti; dove non è documentata viene scritto «Non indicato».
          </p>
        </section>

        <section className="info-card">
          <h2 className="section-title">Segnalare un errore</h2>
          <p className="small">
            Apri la scheda del luogo e usa «Segnala un problema». Le segnalazioni vengono controllate sulla fonte ufficiale prima di modificare
            orari o servizi.
          </p>
        </section>

        <section className="info-card">
          <h2 className="section-title">Note legali</h2>
          <p className="tiny muted">
            Progetto indipendente senza scopo di lucro. Le fotografie provengono da Wikimedia Commons e sono usate con licenze libere, con
            attribuzione e indicazione delle modifiche nella scheda di ogni luogo. I dati cartografici derivano da OpenStreetMap (ODbL).
            «Ferrara Study Map» non è un marchio dell&apos;Università degli Studi di Ferrara.
          </p>
          <p className="tiny muted" style={{ marginTop: 8 }}>
            Licenze di terze parti (MapLibre GL JS, React, Workbox, font OFL, dati OpenStreetMap):{" "}
            <a href="/THIRD_PARTY_NOTICES.txt" target="_blank" rel="noopener noreferrer">THIRD_PARTY_NOTICES.txt</a>.
          </p>
        </section>
      </div>

      <div className="info-footer">
        <span>
          <MapIcon size={15} />
          <span className="tiny">Versione {meta.version} · dati aggiornati al {formatDateLong(meta.generatedAt.slice(0, 10))}</span>
        </span>
        <span>
          <ClockIcon size={15} />
          <span className="tiny">Fuso orario Europe/Rome</span>
        </span>
        <span>
          <CheckIcon size={15} />
          <span className="tiny">Nessun tracciamento</span>
        </span>
        <span>
          <CameraIcon size={15} />
          <span className="tiny">Foto con licenza libera</span>
        </span>
        <span>
          <InfoIcon size={15} />
          <span className="tiny">Progetto indipendente</span>
        </span>
      </div>
    </div>
  );
}
