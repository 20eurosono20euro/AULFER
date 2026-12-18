import type { Poi } from "../types";
import { CloseIcon, NavigationIcon } from "./icons";
import { mapLink } from "../lib/geo";

export function PoiDetail({ poi, onClose }: { poi: Poi; onClose: () => void }) {
  const photo = poi.photo;
  return (
    <aside className="poi-card" role="dialog" aria-label={poi.name}>
      <div className="poi-head">
        {photo ? <img className="card-photo" src={photo.thumb} alt="" width={62} height={62} loading="lazy" /> : null}
        <div className="poi-body">
          <p className="poi-name">{poi.name}</p>
          <p className="poi-address">{poi.address}</p>
          <p className="tiny muted poi-note">{poi.note}</p>
        </div>
        <button className="icon-btn" type="button" onClick={onClose} aria-label="Chiudi la scheda del punto di interesse">
          <CloseIcon size={18} />
        </button>
      </div>
      <div className="poi-actions">
        <a className="btn" href={mapLink(poi)} target="_blank" rel="noopener noreferrer">
          <NavigationIcon size={16} />
          Apri nelle mappe
        </a>
        {photo ? (
          <a className="tiny muted" href={photo.sourceUrl} target="_blank" rel="noopener noreferrer">
            Foto: {photo.author} · {photo.license}
          </a>
        ) : null}
      </div>
    </aside>
  );
}
