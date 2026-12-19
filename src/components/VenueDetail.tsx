import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import type { Tri, Venue } from "../types";
import { getStatus, activeNotices, weekOverview, type Status } from "../lib/hours";
import { formatDateLong, formatSeats, formatRooms } from "../lib/format";
import { directionsUrl } from "../lib/geo";
import { StatusPill } from "./StatusPill";
import { RatingPanel } from "./RatingPanel";
import { ReportForm } from "./ReportForm";
import {
  AccessibilityIcon,
  AlertIcon,
  BookIcon,
  ChevronLeftIcon,
  ClockIcon,
  CloseIcon,
  GlobeIcon,
  MailIcon,
  NavigationIcon,
  PhoneIcon,
  PowerIcon,
  ShareIcon,
  SnowIcon,
  UsersIcon,
  WifiIcon,
} from "./icons";
import "../styles-detail.css";

type TriTone = "yes" | "no" | "partial" | "unknown";

const TRI: Record<Tri, { text: string; tone: TriTone }> = {
  yes: { text: "Sì", tone: "yes" },
  no: { text: "No", tone: "no" },
  partial: { text: "Parziale", tone: "partial" },
  unknown: { text: "Non indicato", tone: "unknown" },
};

const CATEGORY_TEXT: Record<Venue["category"], string> = {
  biblioteca: "Biblioteca",
  dipartimento: "Dipartimento",
  "sede-esterna": "Sede esterna",
  altro: "Altro",
};

function TriRow({ label, value, note, icon }: { label: string; value: Tri; note: string | null; icon?: ReactNode }) {
  const info = TRI[value];
  return (
    <div className="svc-row">
      <span className="svc-icon">{icon}</span>
      <span className="svc-label">
        <span className="svc-name">{label}</span>
        {note ? <span className="svc-note">{note}</span> : null}
      </span>
      <span className={"svc-value " + info.tone}>
        {info.tone !== "unknown" ? <span className="svc-dot" aria-hidden="true" /> : null}
        {info.text}
      </span>
    </div>
  );
}

/**
 * Scheda sede a tutto schermo. Gerarchia: titolo e stato, azioni primarie,
 * due tab (Informazioni / Valutazione). Nel tab Informazioni restano in chiaro
 * solo orari, spazi, servizi e contatti; fonti, credito foto, note legali e
 * segnalazione stanno in sottogruppi richiudibili.
 */
export function VenueDetail(props: { venue: Venue; now: Date; onClose: () => void; onToast: (message: string) => void }) {
  const { venue, now, onClose, onToast } = props;
  const [status, setStatus] = useState<Status>(() => getStatus(venue.hours, now));
  const [tab, setTab] = useState<"info" | "rating">("info");
  const [zoom, setZoom] = useState(false);
  const photo = venue.photo;
  const heroZoomRef = useRef<HTMLButtonElement | null>(null);
  const lightboxRef = useRef<HTMLDivElement | null>(null);
  const lightboxCloseRef = useRef<HTMLButtonElement | null>(null);
  const hadZoom = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => setStatus(getStatus(venue.hours, new Date())), 60_000);
    return () => window.clearInterval(timer);
  }, [venue.hours]);

  // Il lightbox e un dialogo modale: il focus entra, resta intrappolato e
  // torna al pulsante che lo ha aperto quando si chiude.
  useEffect(() => {
    if (zoom) {
      hadZoom.current = true;
      lightboxCloseRef.current?.focus();
      return;
    }
    if (hadZoom.current) {
      hadZoom.current = false;
      heroZoomRef.current?.focus();
    }
  }, [zoom]);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const root = lightboxRef.current;
      if (!root) return;
      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], [tabindex]:not([tabindex=\"-1\"])"),
      ).filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) return;
      const first = focusable[0] as HTMLElement;
      const last = focusable[focusable.length - 1] as HTMLElement;
      const active = document.activeElement as HTMLElement | null;
      if (event.shiftKey) {
        if (active === first || !root.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !root.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (zoom) {
        setZoom(false);
        return;
      }
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, zoom]);

  const share = async () => {
    const url = window.location.origin + "/#/sede/" + venue.id;
    const payload = { title: venue.name, text: venue.name + " — Ferrara Study Map", url };
    try {
      if (navigator.share) {
        await navigator.share(payload);
        return;
      }
      await navigator.clipboard.writeText(url);
      onToast("Link copiato negli appunti");
    } catch {
      onToast("Non è stato possibile condividere il link");
    }
  };

  const localIso = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const notices = activeNotices(venue.hours, localIso);
  const week = weekOverview(venue.hours, new Date());
  const weekNotes = Array.from(new Set(week.map((row) => row.note).filter((note): note is string => Boolean(note))));
  const isExpired = status.kind === "expired";
  const phone = venue.contacts.phone;
  const email = venue.contacts.email;
  const website = venue.contacts.website.replace(/^https?:\/\//, "");

  const onTabKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft" || event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const next = event.key === "ArrowLeft" || event.key === "Home" ? "info" : "rating";
      setTab(next);
      const id = next === "info" ? "tab-info" : "tab-rating";
      window.setTimeout(() => document.getElementById(id)?.focus(), 0);
    }
  };

  return (
    <div className="detail" role="dialog" aria-modal="true" aria-labelledby="detail-title">
      <header className="detail-head">
        <div className="detail-head-inner">
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Chiudi la scheda">
            <ChevronLeftIcon size={22} />
          </button>
          <span className="detail-head-gap" aria-hidden="true" />
          <button className="icon-btn" type="button" onClick={share} aria-label="Condividi la scheda">
            <ShareIcon size={19} />
          </button>
          <a className="icon-btn" href={directionsUrl(venue)} target="_blank" rel="noopener noreferrer" aria-label="Indicazioni stradali">
            <NavigationIcon size={19} />
          </a>
        </div>
      </header>

      <div className="detail-scroll">
        <div className="detail-body">
          {photo ? (
            <figure className="hero">
              <button
                className="hero-zoom"
                type="button"
                ref={heroZoomRef}
                onClick={() => setZoom(true)}
                aria-label={"Ingrandisci la foto: " + (photo.title || venue.name)}
              >
                <img src={photo.src} alt={photo.caption || photo.title} width={photo.width} height={photo.height} decoding="async" />
              </button>
              <figcaption className="hero-credit">{photo.credit}</figcaption>
            </figure>
          ) : null}

          <h1 className="detail-title" id="detail-title">{venue.name}</h1>
          <p className="detail-sub">
            {CATEGORY_TEXT[venue.category]} · {venue.address.street} · {venue.address.city}
          </p>
          <div className="detail-status">
            <StatusPill status={status} />
            {status.detail ? <span className="detail-status-text">{status.detail}</span> : null}
          </div>

          <div className="actions detail-actions">
            <a className="btn btn-primary" href={directionsUrl(venue)} target="_blank" rel="noopener noreferrer">
              <NavigationIcon size={17} />
              Indicazioni
            </a>
            {phone ? (
              <a className="btn" href={"tel:" + phone.replace(/\s+/g, "")}>
                <PhoneIcon size={17} />
                Chiama
              </a>
            ) : null}
            <a className="btn" href={venue.contacts.website} target="_blank" rel="noopener noreferrer">
              <GlobeIcon size={17} />
              Sito
            </a>
          </div>

          {isExpired ? (
            <div className="notice notice-warn detail-notice">
              <AlertIcon size={16} />
              <div>
                <strong>Orari non più validi.</strong>
                <p>Il periodo di validità pubblicato ({venue.hours.publishedValidity}) è terminato: verifica la fonte ufficiale prima di andare.</p>
              </div>
            </div>
          ) : null}

          {notices.length > 0 ? (
            <div className="notice detail-notice">
              <ClockIcon size={16} />
              <div>
                <strong>Eccezioni in corso</strong>
                {notices.map((text) => (
                  <p key={text}>{text}</p>
                ))}
              </div>
            </div>
          ) : null}

          <div className="segmented" role="tablist" aria-label="Sezioni della scheda" onKeyDown={onTabKey}>
            <button
              className="seg"
              type="button"
              role="tab"
              id="tab-info"
              aria-selected={tab === "info"}
              aria-controls="panel-info"
              tabIndex={tab === "info" ? 0 : -1}
              onClick={() => setTab("info")}
            >
              Informazioni
            </button>
            <button
              className="seg"
              type="button"
              role="tab"
              id="tab-rating"
              aria-selected={tab === "rating"}
              aria-controls="panel-rating"
              tabIndex={tab === "rating" ? 0 : -1}
              onClick={() => setTab("rating")}
            >
              Valutazione
            </button>
          </div>

          {tab === "rating" ? (
            <div className="detail-panel" role="tabpanel" id="panel-rating" aria-labelledby="tab-rating" key="rating">
              <RatingPanel venueId={venue.id} />
            </div>
          ) : (
            <div className="detail-panel" role="tabpanel" id="panel-info" aria-labelledby="tab-info" key="info">
              <section className="section" aria-labelledby="hours-title">
                <h2 className="section-title" id="hours-title">Orari</h2>
                <table className="week">
                  <caption className="sr-only">Orari dei prossimi sette giorni</caption>
                  <tbody>
                    {week.map((row) => {
                      const closed = row.ranges.length === 0;
                      return (
                        <tr key={row.date} className={row.isToday ? "today" : undefined}>
                          <th scope="row">{row.relativeLabel || row.weekdayLabel.slice(0, 3)}</th>
                          <td className={closed ? "week-closed" : undefined}>
                            {closed ? (row.state === "unknown-day" ? "Non indicato" : "Chiuso") : row.ranges.map((range) => range[0] + "–" + range[1]).join(" · ")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {weekNotes.length > 0 ? (
                  <div className="week-notes">
                    {weekNotes.map((note) => (
                      <p key={note} className="week-note">{note}</p>
                    ))}
                  </div>
                ) : null}
                <details className="group">
                  <summary>Dettagli degli orari</summary>
                  <div className="group-body">
                    <dl className="kv">
                      <dt>Fonte</dt>
                      <dd>
                        <a href={venue.hours.sourceUrl} target="_blank" rel="noopener noreferrer">{venue.hours.sourceLabel}</a>
                        <span className="kv-sub">Consultata il {formatDateLong(venue.hours.verifiedAt)}</span>
                      </dd>
                      <dt>Validità</dt>
                      <dd>{venue.hours.publishedValidity}</dd>
                      <dt>Festivi</dt>
                      <dd>{venue.hours.holidayPolicy === "closed" ? "Chiuso nei festivi nazionali" : "Orario non indicato dalla fonte"}</dd>
                    </dl>
                    <p className="group-note">
                      Gli orari sono quelli pubblicati dall&apos;ente. In caso di difformità vale sempre la comunicazione ufficiale.
                    </p>
                  </div>
                </details>
              </section>

              <div className="detail-groups">
                <details className="group">
                  <summary>Spazi e servizi</summary>
                  <div className="group-body">
                    <h3 className="group-label">Spazi e postazioni</h3>
                    <div className="facts">

                    <span className="fact"><UsersIcon size={16} /> {formatSeats(venue.seatsTotal)}</span>
                    <span className="fact"><BookIcon size={16} /> {formatRooms(venue.rooms.length)}</span>
                    {venue.ac === "yes" ? <span className="fact"><SnowIcon size={16} /> Climatizzata</span> : null}
                    </div>
                    {venue.rooms.length > 0 ? (
                    <ul className="room-list">
                      {venue.rooms.map((room) => (
                        <li key={room.name} className="room-row">
                          <span className="room-name">{room.name}</span>
                          <span className="room-meta">{room.floor} · {formatSeats(room.seats)}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="section-note">Dettaglio delle singole sale non indicato dalla fonte ufficiale.</p>
                  )}
                    <h3 className="group-label">Servizi</h3>
                    <div className="svc-list">
                    <TriRow label="Wi-Fi" value={venue.wifi ? "yes" : "unknown"} note={venue.wifiNote} icon={<WifiIcon size={17} />} />
                    <TriRow label="Prese elettriche" value={venue.power} note={null} icon={<PowerIcon size={17} />} />
                    <TriRow label="Accessibilità" value={venue.accessible} note={venue.accessibleNote} icon={<AccessibilityIcon size={17} />} />
                    <TriRow label="Accesso alle sale" value={venue.access} note={null} icon={<UsersIcon size={17} />} />
                    <TriRow label="Climatizzazione" value={venue.ac} note={venue.acNote} icon={<SnowIcon size={17} />} />
                
                    </div>
                  </div>
                </details>

                <details className="group">
                  <summary>Contatti</summary>
                  <div className="group-body">
                    <dl className="kv contact-kv">
                    <dt>Indirizzo</dt>
                    <dd>{venue.address.full}</dd>
                    <dt>Gestore</dt>
                    <dd>{venue.operator}</dd>
                    {phone ? (
                      <>
                        <dt>Telefono</dt>
                        <dd>
                          <a className="contact-link" href={"tel:" + phone.replace(/\s+/g, "")}>
                            <PhoneIcon size={15} />
                            <span>{phone}</span>
                          </a>
                        </dd>
                      </>
                    ) : null}
                    {email ? (
                      <>
                        <dt>Email</dt>
                        <dd>
                          <a className="contact-link" href={"mailto:" + email}>
                            <MailIcon size={15} />
                            <span>{email}</span>
                          </a>
                        </dd>
                      </>
                    ) : null}
                    <dt>Sito</dt>
                    <dd>
                      <a className="contact-link" href={venue.contacts.website} target="_blank" rel="noopener noreferrer">
                        <GlobeIcon size={15} />
                        <span>{website}</span>
                      </a>
                    </dd>
                    </dl>
                    {venue.notes.length > 0 ? (
                      <div className="venue-notes">
                        {venue.notes.map((note) => (
                          <p key={note}>{note}</p>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </details>

                <details className="group">
                  <summary>Dati e verifiche</summary>
                  <div className="group-body">
                    <h3 className="group-label">Fonti</h3>
                    <ul className="source-list">
                      {venue.sources.map((source) => (
                        <li key={source.url} className="source-row">
                          <a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a>
                          <span className="source-date">consultata il {formatDateLong(source.accessed)}</span>
                        </li>
                      ))}
                    </ul>
                    <h3 className="group-label">Posizione</h3>
                    <p className="group-text">
                      Posizione geografica con precisione «{venue.geo.precision}», ricavata da {venue.geo.source}.
                    </p>
                    {photo ? (
                      <>
                        <h3 className="group-label">Crediti della foto</h3>
                        <div className="photo-credits">
                          <p>{photo.title} — {photo.author}</p>
                          <p>
                            Licenza: <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a>
                            {" · "}
                            <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer">pagina originale</a>
                          </p>
                          {photo.changes ? <p>Modifiche: {photo.changes}</p> : null}
                        </div>
                      </>
                    ) : null}
                    <p className="group-text group-note">
                      Le informazioni non documentate sono indicate come «Non indicato» e non vengono dedotte.
                    </p>
                  </div>
                </details>

                <details className="group">
                  <summary>Segnala un problema</summary>
                  <div className="group-body">
                    <ReportForm venueId={venue.id} venueName={venue.name} />
                  </div>
                </details>
              </div>
            </div>
          )}

          <footer className="detail-footer">
            <p className="detail-disclaimer">
              Ferrara Study Map è un progetto indipendente e non è un servizio ufficiale dell&apos;Università degli Studi di Ferrara. Posti,
              servizi e orari sono trascritti dalle fonti pubbliche citate e possono cambiare senza preavviso.
            </p>
            <div className="actions detail-footer-actions">
              <button className="btn" type="button" onClick={onClose}>Torna alla mappa</button>
            </div>
          </footer>
        </div>
      </div>

      {photo && zoom ? (
        <div
          className="lightbox"
          ref={lightboxRef}
          role="dialog"
          aria-modal="true"
          aria-label={"Foto: " + (photo.title || venue.name)}
          onClick={(event) => {
            if (event.target === event.currentTarget) setZoom(false);
          }}
        >
          <button className="icon-btn lightbox-close" type="button" ref={lightboxCloseRef} autoFocus onClick={() => setZoom(false)} aria-label="Chiudi la foto">
            <CloseIcon size={20} />
          </button>
          <img src={photo.src} alt={photo.caption || photo.title} width={photo.width} height={photo.height} decoding="async" />
          <p className="lightbox-credit">{photo.credit}</p>
        </div>
      ) : null}
    </div>
  );
}
