import type { Venue } from "../types";
import type { Status } from "../lib/hours";
import { formatDistance, formatSeats } from "../lib/format";
import { CATEGORY_LABELS } from "../data/dataset";
import { StatusPill } from "./StatusPill";
import { BookIcon } from "./icons";

export function VenueCard(props: {
  venue: Venue;
  status: Status;
  distance: number | null;
  onOpen: (id: string) => void;
  /**
   * In «Aperto adesso» le sedi chiuse mostrano quando riaprono (es. «Apre
   * lunedì alle 09:00») al posto della distanza: e l informazione che serve
   * per decidere quando tornare.
   */
  showNextOpen?: boolean;
}) {
  const { venue, status, distance, onOpen, showNextOpen = false } = props;
  const photo = venue.photo;
  // In elenco restano solo le informazioni per decidere: tipo, via, stato,
  // posti e distanza (o riapertura, nella tab «Aperto»). Orario di chiusura e
  // gestore sono nella scheda.
  const meta = [CATEGORY_LABELS[venue.category], venue.address.street].filter(Boolean).join(" · ");
  // Solo per le sedi chiuse con una riapertura prevista: "Apre oggi/domani/…".
  // Gli orari da verificare o senza apertura prevista restano senza riga extra.
  const nextOpen =
    showNextOpen && status.kind === "closed" && status.detail?.startsWith("Apre") ? status.detail : null;
  return (
    <button className="card" type="button" onClick={() => onOpen(venue.id)} aria-label={"Apri la scheda di " + venue.name}>
      <span className="card-top">
        {photo ? (
          <img className="card-photo" src={photo.thumb} alt="" width={56} height={56} loading="lazy" decoding="async" />
        ) : (
          <span className="card-photo card-photo-empty" aria-hidden="true">
            <BookIcon size={22} />
          </span>
        )}
        <span className="card-body">
          <span className="card-title">{venue.name}</span>
          <span className="card-meta">{meta}</span>
        </span>
      </span>
      <span className="card-foot">
        <StatusPill status={status} short title={status.detail ?? undefined} />
        <span className="card-facts">
          {nextOpen ? <span className="card-next">{nextOpen}</span> : null}
          <span>{formatSeats(venue.seatsTotal)}</span>
          {!nextOpen && distance !== null ? <span>{formatDistance(distance)}</span> : null}
        </span>
      </span>
    </button>
  );
}
