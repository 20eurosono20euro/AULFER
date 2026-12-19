import type { Venue } from "../types";
import type { Status } from "../lib/hours";
import { VenueCard } from "./VenueCard";
import { SearchIcon } from "./icons";

export interface VenueListItem {
  venue: Venue;
  status: Status;
  distance: number | null;
}

export function VenueList(props: {
  items: VenueListItem[];
  onOpen: (id: string) => void;
  emptyTitle: string;
  emptyText: string;
  /** Se presente, lo stato vuoto mostra il pulsante «Azzera ricerca e filtri». */
  onReset?: () => void;
  /** Variante compatta (senza icona): usata quando non ci sono sedi aperte. */
  compact?: boolean;
  /** In «Aperto adesso»: le sedi chiuse mostrano la prossima apertura. */
  showNextOpen?: boolean;
}) {
  const { items, onOpen, emptyTitle, emptyText, onReset, compact = false, showNextOpen = false } = props;
  if (items.length === 0) {
    return (
      <div className={"empty" + (compact ? " empty-compact" : "")}>
        {compact ? (
          <strong>{emptyTitle}</strong>
        ) : (
          <span className="empty-head">
            <SearchIcon size={18} />
            <strong>{emptyTitle}</strong>
          </span>
        )}
        <span>{emptyText}</span>
        {onReset ? (
          <button className="btn" type="button" onClick={onReset}>
            Azzera ricerca e filtri
          </button>
        ) : null}
      </div>
    );
  }
  return (
    <div>
      {items.map((item) => (
        <VenueCard
          key={item.venue.id}
          venue={item.venue}
          status={item.status}
          distance={item.distance}
          onOpen={onOpen}
          showNextOpen={showNextOpen}
        />
      ))}
    </div>
  );
}
