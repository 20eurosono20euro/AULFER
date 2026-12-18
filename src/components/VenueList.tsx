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
}) {
  const { items, onOpen, emptyTitle, emptyText } = props;
  if (items.length === 0) {
    return (
      <div className="empty">
        <SearchIcon size={26} />
        <strong>{emptyTitle}</strong>
        <span>{emptyText}</span>
      </div>
    );
  }
  return (
    <div>
      {items.map((item) => (
        <VenueCard key={item.venue.id} venue={item.venue} status={item.status} distance={item.distance} onOpen={onOpen} />
      ))}
    </div>
  );
}
