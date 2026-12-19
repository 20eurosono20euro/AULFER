import { dataset } from "../data/dataset";
import { formatDateLong, formatInteger } from "../lib/format";
import type { Status } from "../lib/hours";
import { StatusPill } from "../components/StatusPill";
import { BrandMark } from "../components/icons";
import "../styles-info.css";

const STATUS_HELP: { kind: Status["kind"]; text: string }[] = [
  { kind: "open", text: "Aperta adesso, secondo gli orari pubblicati." },
  { kind: "closing-soon", text: "Mancano meno di 30 minuti alla chiusura." },
  { kind: "closed", text: "Fuori orario o chiusa oggi; se nota, è indicata la prossima apertura." },
  { kind: "unknown", text: "La fonte non documenta l'orario di oggi, per esempio nei festivi." },
  { kind: "expired", text: "Il periodo di validità degli orari è finito: i dati vanno riverificati." },
];

/** Stato fittizio per la legenda: bastano il tipo e l'etichetta breve di StatusPill. */
function legendStatus(kind: Status["kind"]): Status {
  return { kind, label: "", detail: null, closesAt: null, opensAt: null, note: null, source: "weekly", ranges: [] };
}

const GITHUB_ISSUES = "https://github.com/20eurosono20euro/AULFER/issues";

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
  const updated = formatDateLong(meta.generatedAt.slice(0, 10));
  return (
    <div className="info-page">
      <div className="info-shell">
        <header className="info-head">
          <BrandMark size={44} />
          <div className="info-head-text">
            <h1>Ferrara Study Map</h1>
            <p className="info-sub">Sale studio e biblioteche di Ferrara · progetto indipendente</p>
          </div>
        </header>

        <div className="info-groups">
          <details className="info-card info-group group" open>
            <summary>
              <h2 className="info-group-title">Come funziona</h2>
            </summary>
            <div className="group-body info-group-body">
              <p className="info-text">
                {meta.venueCount} luoghi dove studiare a Ferrara (biblioteche, dipartimenti, sedi esterne) con {formatInteger(meta.seatCount)}{" "}
                postazioni e gli orari pubblicati dagli enti; lo stato è calcolato sul fuso di Roma. Progetto indipendente, senza pubblicità né
                tracciamento: non è un servizio ufficiale dell&apos;Università di Ferrara, in caso di difformità valgono le comunicazioni degli enti.
              </p>

              <h3 className="info-subtitle">Come si leggono gli stati</h3>
              <ul className="info-status">
                {STATUS_HELP.map((item) => (
                  <li key={item.kind}>
                    <StatusPill status={legendStatus(item.kind)} short />
                    <span className="info-status-text">{item.text}</span>
                  </li>
                ))}
              </ul>

              <h3 className="info-subtitle">Aspetto</h3>
              <p className="info-text">
                Tema chiaro o scuro del dispositivo; puoi forzarlo qui sotto (la scelta resta in questo browser).
              </p>
              <div className="theme-choices" role="group" aria-label="Tema dell'interfaccia">
                <button type="button" className="chip" aria-pressed={themeMode === "auto"} onClick={() => onThemeMode("auto")}>Automatico</button>
                <button type="button" className="chip" aria-pressed={themeMode === "light"} onClick={() => onThemeMode("light")}>Chiaro</button>
                <button type="button" className="chip" aria-pressed={themeMode === "dark"} onClick={() => onThemeMode("dark")}>Scuro</button>
              </div>
              <p className="info-note info-theme-note" aria-live="polite">
                {themeMode === "auto"
                  ? "Tema automatico: ora " + (resolvedTheme === "dark" ? "scuro" : "chiaro") + ", segue il dispositivo."
                  : "Tema forzato: " + (resolvedTheme === "dark" ? "scuro" : "chiaro") + ". Con «Automatico» torna a seguire il dispositivo."}
              </p>
            </div>
          </details>

          <details className="info-card info-group group">
            <summary>
              <h2 className="info-group-title">Mappa, 3D e installazione</h2>
            </summary>
            <div className="group-body info-group-body">
              <p className="info-text">
                La mappa usa dati OpenStreetMap distribuiti da OpenFreeMap, senza chiavi né tracciamento. Il pulsante 3D accanto ai controlli
                inclina la camera e dà volume agli edifici con le altezze dei dati; premuto di nuovo torna in pianta. Per ruotare: due dita sul
                touch, Ctrl + trascina (o tasto destro) con il mouse, Maiusc + frecce da tastiera.
              </p>
              <p className="info-text">
                <strong>In 3D</strong> compaiono i monumenti modellati con Blender da footprint e altezze OpenStreetMap: Castello Estense (quattro
                torri e fossato), Cattedrale di San Giorgio, Palazzo dei Diamanti, Palazzo della Ragione e Palazzo Municipale.
              </p>
              <p className="info-note">
                La vista 3D si attiva da un livello di zoom in cui gli edifici sono disponibili. Con «riduci il movimento» la camera si sposta senza
                animazione. Se le tessere non sono raggiungibili o lo stile non si carica, compare un avviso con «Riprova»: elenco e schede restano
                utilizzabili; senza i glifi di OpenFreeMap la mappa resta leggibile ma senza nomi.
              </p>

              <h3 className="info-subtitle">Installazione sul telefono</h3>
              <dl className="kv info-install">
                <dt>iPhone</dt>
                <dd>Safari: «Condividi», poi «Aggiungi alla schermata Home».</dd>
                <dt>Android</dt>
                <dd>Chrome: dal menu, «Installa app» o «Aggiungi alla schermata Home».</dd>
                <dt>Computer</dt>
                <dd>Nella barra degli indirizzi compare l&apos;icona di installazione.</dd>
              </dl>
              <p className="info-note">
                Senza rete restano disponibili l&apos;interfaccia e le schede già visitate; la mappa richiede una connessione per le tessere non ancora in cache.
              </p>
            </div>
          </details>

          <details className="info-card info-group group">
            <summary>
              <h2 className="info-group-title">Dati, fonti e licenze</h2>
            </summary>
            <div className="group-body info-group-body">
              <h3 className="info-subtitle">Da dove vengono i dati</h3>
              <p className="info-text">
                Orari, sale, posti e servizi sono trascritti dalle pagine pubbliche degli enti, consultate il {updated}. Ogni scheda elenca le fonti
                e la data di consultazione; quando una fonte non documenta un&apos;informazione, la scheda scrive «Non indicato» invece di stimarla.
              </p>
              <h3 className="info-subtitle">Fonti</h3>
              <ul className="info-links">
                {meta.primarySources.map((source) => (
                  <li key={source.url}>
                    <a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a>
                  </li>
                ))}
                <li>
                  <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap — dati cartografici</a>
                </li>
                <li>
                  <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles — dati derivati da OpenStreetMap</a>
                </li>
                <li>
                  <a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap — tessere vettoriali e stili</a>
                </li>
                <li>
                  <a href="https://commons.wikimedia.org/" target="_blank" rel="noopener noreferrer">Wikimedia Commons — fotografie e licenze</a>
                </li>
              </ul>
              <p className="info-note">{meta.disclaimer}</p>
              <h3 className="info-subtitle">Segnalare un errore</h3>
              <p className="info-text">
                Apri la scheda del luogo e usa «Segnala un problema»: controlliamo la fonte ufficiale prima di modificare orari o servizi.
              </p>
              <h3 className="info-subtitle">Note legali</h3>
              <p className="info-note">
                Progetto indipendente senza scopo di lucro. Le fotografie provengono da Wikimedia Commons e sono usate con licenze libere, con
                attribuzione e indicazione delle modifiche nella scheda di ogni luogo. I dati cartografici derivano da OpenStreetMap (ODbL).
                «Ferrara Study Map» non è un marchio dell&apos;Università degli Studi di Ferrara. Licenze di terze parti (MapLibre GL JS, React,
                Workbox, font OFL, dati OpenStreetMap):{" "}
                <a href="/THIRD_PARTY_NOTICES.txt" target="_blank" rel="noopener noreferrer">THIRD_PARTY_NOTICES.txt</a>.
              </p>
            </div>
          </details>

          <details className="info-card info-group group">
            <summary>
              <h2 className="info-group-title">Privacy e dati personali</h2>
            </summary>
            <div className="group-body info-group-body">
              <p className="info-text">
                Nessun cookie di profilazione, nessuna condivisione per finalità pubblicitarie. Il voto è anonimo: conserviamo solo un hash tecnico
                del dispositivo (irreversibile, con sale) per impedire voti duplicati e permetterti di modificare il tuo voto; i voti restano finché
                la sede è pubblicata.
              </p>
              <p className="info-text">
                Per limitare gli abusi conserviamo per 24 ore un hash dell&apos;indirizzo IP (mai l&apos;IP in chiaro) e, per le segnalazioni, un hash
                dell&apos;IP per 180 giorni. Le segnalazioni sono conservate per 180 giorni; il contatto facoltativo viene cancellato quando la
                segnalazione è chiusa e nulla viene pubblicato in automatico.
              </p>
              <p className="info-text">
                Il pannello di amministrazione usa un cookie tecnico (fsm_admin), necessario alla sessione e senza finalità di tracciamento.
              </p>
              <p className="info-text">
                L&apos;app è ospitata su Cloudflare Pages e, quando attiva, usa la verifica anti-spam Turnstile: Cloudflare e Turnstile ricevono la
                richiesta e l&apos;indirizzo IP in chiaro, come per qualsiasi sito ospitato, per sicurezza e protezione dagli abusi; il database
                dell&apos;app conserva solo hash con sale, non indirizzi IP. La mappa carica tessere e stili da OpenFreeMap, che riceve la richiesta
                come qualsiasi sito contattato.
              </p>
              <p className="info-text">
                Titolare del trattamento e contatti per i diritti (accesso, rettifica, cancellazione): il gestore del progetto, tramite le issue
                pubbliche del repository{" "}
                <a href={GITHUB_ISSUES} target="_blank" rel="noopener noreferrer">github.com/20eurosono20euro/AULFER</a>.
              </p>
            </div>
          </details>

          <details className="info-card info-group group">
            <summary>
              <h2 className="info-group-title">Accessibilità</h2>
            </summary>
            <div className="group-body info-group-body">
              <p className="info-text">
                Bersagli tattili di almeno 44 px per tutti i controlli, compresi lo zoom della mappa e la cancellazione della ricerca; i tre link del
                credito dati sono link testuali inline, esenti dalla soglia dei 44 px ai sensi di WCAG 2.5.8, con focus visibile. Contrasti conformi
                a WCAG 2.2 AA per il testo, etichette ARIA in italiano, focus visibile su ogni controllo, «riduci il movimento» rispettato e nessun
                testo informativo lungo in maiuscolo.
              </p>
              <p className="info-text">
                Le informazioni sull&apos;accessibilità fisica delle sedi sono quelle dichiarate dagli enti; dove non sono documentate viene scritto
                «Non indicato».
              </p>
            </div>
          </details>
        </div>

        <footer className="info-footer">
          <span>Versione {meta.version}</span>
          <span>dati aggiornati al {updated}</span>
          <span>fuso Europe/Rome</span>
          <span>nessun tracciamento</span>
        </footer>
      </div>
    </div>
  );
}
