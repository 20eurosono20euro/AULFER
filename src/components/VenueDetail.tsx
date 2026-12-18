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
  CloseIcon,
  AlertIcon,
  BookIcon,
  ChevronLeftIcon,
  ClockIcon,
  GlobeIcon,
  NavigationIcon,
  PhoneIcon,
  PowerIcon,
  ShareIcon,
  SnowIcon,
  UsersIcon,
  WifiIcon,
} from "./icons";

const TRI: Record<Tri, { text: string; tone: "yes" | "no" | "unknown" }> = {
  yes: { text: "Sì", tone: "yes" },
  no: { text: "No", tone: "no" },
  partial: { text: "Parziale", tone: "unknown" },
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
      <span className={"svc-value " + info.tone}>{info.text}</span>
    </div>
  );
}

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
  const isExpired = status.kind === "expired";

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
      <div className="detail-head">
        <button className="icon-btn" type="button" onClick={onClose} aria-label="Chiudi la scheda">
          <ChevronLeftIcon size={22} />
        </button>
        <span style={{ flex: 1 }} />
        <button className="icon-btn" type="button" onClick={share} aria-label="Condividi la scheda">
          <ShareIcon size={19} />
        </button>
        <a className="icon-btn" href={directionsUrl(venue)} target="_blank" rel="noopener noreferrer" aria-label="Indicazioni stradali">
          <NavigationIcon size={19} />
        </a>
      </div>

      <div className="detail-scroll">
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

        <div className="detail-body">
          <h1 className="detail-title" id="detail-title">{venue.name}</h1>
          <p className="detail-sub">
            {CATEGORY_TEXT[venue.category]} · {venue.address.street} · {venue.address.city}
          </p>
          <div className="detail-status row">
            <StatusPill status={status} />
            <span className="small muted">{status.detail}</span>
          </div>

          {isExpired ? (
            <div className="notice notice-warn">
              <AlertIcon size={16} />
              <div>
                <strong>Orari non più validi.</strong>
                <p>Il periodo di validità pubblicato ({venue.hours.publishedValidity}) è terminato: verifica la fonte ufficiale prima di andare.</p>
              </div>
            </div>
          ) : null}

          <div className="actions">
            <a className="btn btn-primary" href={directionsUrl(venue)} target="_blank" rel="noopener noreferrer">
              <NavigationIcon size={17} />
              Indicazioni
            </a>
            {venue.contacts.phone ? (
              <a className="btn" href={"tel:" + venue.contacts.phone.replace(/\s+/g, "")}>
                <PhoneIcon size={17} />
                Chiama
              </a>
            ) : null}
            <a className="btn" href={venue.contacts.website} target="_blank" rel="noopener noreferrer">
              <GlobeIcon size={17} />
              Sito
            </a>
          </div>

          {notices.length > 0 ? (
            <div className="notice">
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
              <ClockIcon size={15} /> Informazioni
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
              <UsersIcon size={15} /> Valutazione
            </button>
          </div>

          {tab === "rating" ? (
            <div role="tabpanel" id="panel-rating" aria-labelledby="tab-rating">
              <RatingPanel venueId={venue.id} />
            </div>
          ) : (
            <div role="tabpanel" id="panel-info" aria-labelledby="tab-info">
          <section className="section" aria-labelledby="hours-title">
            <h2 className="section-title" id="hours-title">Orari</h2>
            <table className="week">
              <caption className="sr-only">Orari dei prossimi sette giorni</caption>
              <tbody>
                {week.map((row) => (
                  <tr key={row.date} className={row.isToday ? "today" : undefined}>
                    <th scope="row">{row.relativeLabel || row.weekdayLabel.slice(0, 3)}</th>
                    <td>
                      {row.ranges.length === 0 ? (row.state === "unknown-day" ? "Non indicato" : "Chiuso") : row.ranges.map((range) => range[0] + "–" + range[1]).join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {week.some((row) => row.note) ? (
              <p className="tiny muted" style={{ marginTop: 8 }}>
                {week.find((row) => row.note)?.note}
              </p>
            ) : null}
            <dl className="kv" style={{ marginTop: 14 }}>
              <dt>Validità</dt>
              <dd>{venue.hours.publishedValidity}</dd>
              <dt>Fonte</dt>
              <dd>
                <a href={venue.hours.sourceUrl} target="_blank" rel="noopener noreferrer">{venue.hours.sourceLabel}</a>
                <span className="tiny muted" style={{ display: "block" }}>Consultata il {formatDateLong(venue.hours.verifiedAt)}</span>
              </dd>
              <dt>Festivi</dt>
              <dd>{venue.hours.holidayPolicy === "closed" ? "Chiuso nei festivi nazionali" : "Orario non indicato dalla fonte"}</dd>
            </dl>
            <p className="tiny muted" style={{ marginTop: 10 }}>
              Gli orari sono quelli pubblicati dall&apos;ente. In caso di difformità vale sempre la comunicazione ufficiale.
            </p>
          </section>

          <section className="section" aria-labelledby="spaces-title">
            <h2 className="section-title" id="spaces-title">Spazi e postazioni</h2>
            <div className="row" style={{ marginBottom: 10 }}>
              <span className="pill" style={{ background: "var(--brick-soft)", color: "var(--brick-dark)" }}>
                <UsersIcon size={13} /> {formatSeats(venue.seatsTotal)}
              </span>
              <span className="pill" style={{ background: "var(--surface-2)", color: "var(--ink-soft)" }}>
                <BookIcon size={13} /> {formatRooms(venue.rooms.length)}
              </span>
              {venue.ac === "yes" ? (
                <span className="pill" style={{ background: "var(--unknown-bg)", color: "var(--unknown)" }}>
                  <SnowIcon size={13} /> Climatizzata
                </span>
              ) : null}
            </div>
            {venue.rooms.length > 0 ? (
              <ul className="stack" style={{ gap: 0 }}>
                {venue.rooms.map((room) => (
                  <li key={room.name} className="room-row">
                    <span className="room-name">{room.name}</span>
                    <span className="room-floor">{room.floor}</span>
                    <span className="room-seats">{room.seats}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="small muted">Dettaglio delle singole sale non indicato dalla fonte ufficiale.</p>
            )}
          </section>

          <section className="section" aria-labelledby="services-title">
            <h2 className="section-title" id="services-title">Servizi</h2>
            <TriRow label="Wi-Fi" value={venue.wifi ? "yes" : "unknown"} note={venue.wifiNote} icon={<WifiIcon size={17} />} />
            <TriRow label="Prese elettriche" value={venue.power} note={null} icon={<PowerIcon size={17} />} />
            <TriRow label="Accessibilità" value={venue.accessible} note={venue.accessibleNote} icon={<AccessibilityIcon size={17} />} />
            <TriRow label="Accesso alle sale" value={venue.access} note={null} icon={<UsersIcon size={17} />} />
            {venue.ac === "partial" || venue.ac === "unknown" ? (
              <TriRow label="Climatizzazione" value={venue.ac} note={venue.acNote} icon={<SnowIcon size={17} />} />
            ) : null}
          </section>

          <section className="section" aria-labelledby="contacts-title">
            <h2 className="section-title" id="contacts-title">Contatti</h2>
            <dl className="kv">
              <dt>Indirizzo</dt>
              <dd>{venue.address.full}</dd>
              <dt>Gestore</dt>
              <dd>{venue.operator}</dd>
              {venue.contacts.phone ? (
                <>
                  <dt>Telefono</dt>
                  <dd><a href={"tel:" + venue.contacts.phone.replace(/\s+/g, "")}>{venue.contacts.phone}</a></dd>
                </>
              ) : null}
              {venue.contacts.email ? (
                <>
                  <dt>Email</dt>
                  <dd><a href={"mailto:" + venue.contacts.email}>{venue.contacts.email}</a></dd>
                </>
              ) : null}
              <dt>Sito</dt>
              <dd><a href={venue.contacts.website} target="_blank" rel="noopener noreferrer">{venue.contacts.website.replace(/^https?:\/\//, "")}</a></dd>
            </dl>
            {venue.notes.length > 0 ? (
              <div style={{ marginTop: 12 }}>
                {venue.notes.map((note) => (
                  <p key={note} className="small muted" style={{ marginTop: 4 }}>{note}</p>
                ))}
              </div>
            ) : null}
          </section>

          <section className="section">
            <h2 className="section-title">Dati e verifiche</h2>
            <ul className="stack">
              {venue.sources.map((source) => (
                <li key={source.url} className="small">
                  <a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a>
                  <span className="tiny muted" style={{ display: "block" }}>consultata il {formatDateLong(source.accessed)}</span>
                </li>
              ))}
            </ul>
            {photo ? (
              <details style={{ marginTop: 12 }}>
                <summary className="small" style={{ cursor: "pointer", fontWeight: 600 }}>Crediti della foto</summary>
                <div className="tiny muted" style={{ marginTop: 8, lineHeight: 1.55 }}>
                  <p>{photo.title} — {photo.author}</p>
                  <p>
                    Licenza: <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a>
                    {" · "}
                    <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer">pagina originale</a>
                  </p>
                  {photo.changes ? <p>Modifiche: {photo.changes}</p> : null}
                </div>
              </details>
            ) : null}
            <p className="tiny muted" style={{ marginTop: 10 }}>
              Posizione geografica con precisione «{venue.geo.precision}», ricavata da {venue.geo.source}. Le informazioni non documentate
              sono indicate come «Non indicato» e non vengono dedotte.
            </p>
          </section>
              <ReportForm venueId={venue.id} venueName={venue.name} />
            </div>
          )}

          <p className="tiny muted" style={{ marginTop: 22 }}>
            Ferrara Study Map è un progetto indipendente e non è un servizio ufficiale dell&apos;Università degli Studi di Ferrara. Posti,
            servizi e orari sono trascritti dalle fonti pubbliche citate e possono cambiare senza preavviso.
          </p>
          <div className="actions">
            <button className="btn" type="button" onClick={onClose}>Torna alla mappa</button>
          </div>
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
