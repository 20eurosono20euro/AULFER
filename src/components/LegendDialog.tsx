import { useEffect, useRef } from "react";
import { MAP_AREA_COLORS, MARKER_PALETTES } from "../lib/mapStyle";
import { CloseIcon } from "./icons";

/**
 * Legenda della mappa: un dialogo breve che spiega i colori di segnaposto e
 * aree e ricorda i 5 monumenti modellati in 3D. Si apre dal quarto controllo
 * sulla mappa; si chiude con Esc, con il pulsante o toccando fuori.
 */
export function LegendDialog(props: { theme: "light" | "dark"; onClose: () => void }) {
  const { theme, onClose } = props;
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const palette = MARKER_PALETTES[theme];
  const areas = MAP_AREA_COLORS[theme];

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [onClose]);

  const statusRows: Array<{ label: string; color: string; desc: string }> = [
    { label: "Aperta adesso", color: palette.status.open, desc: "il cerchio verde: la sede è aperta in questo momento." },
    { label: "Chiude a breve", color: palette.status["closing-soon"], desc: "il cerchio ambra: chiude entro 30 minuti." },
    { label: "Chiusa", color: palette.status.closed, desc: "il cerchio grigio: chiusa secondo gli orari pubblicati." },
    { label: "Da verificare", color: palette.status.unknown, desc: "il cerchio azzurro: orari non indicati o non più validi." },
  ];
  const mapRows: Array<{ label: string; color: string; desc: string; shape: "dot" | "swatch" }> = [
    { label: "Monumenti e luoghi d'interesse", color: palette.poi, desc: "6 punti salienti: toccali per aprirne la scheda.", shape: "dot" },
    { label: "Parchi e giardini", color: areas.park, desc: "le aree verdi.", shape: "swatch" },
    { label: "Acqua", color: areas.water, desc: "il fossato del Castello e i corsi d'acqua.", shape: "swatch" },
    { label: "La tua posizione", color: palette.user, desc: "il punto blu, solo se concedi la posizione.", shape: "dot" },
  ];

  return (
    <div
      className="legend-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="legend-card" role="dialog" aria-modal="true" aria-labelledby="legend-title">
        <div className="legend-head">
          <div>
            <h2 id="legend-title" className="legend-title">Legenda della mappa</h2>
            <p className="legend-sub">Cosa rappresentano colori e simboli.</p>
          </div>
          <button ref={closeRef} className="icon-btn" type="button" onClick={onClose} aria-label="Chiudi la legenda">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="legend-body">
          <h3 className="legend-group">Sedi di studio</h3>
          <ul className="legend-rows">
            {statusRows.map((row) => (
              <li className="legend-row" key={row.label}>
                <span className="legend-dot" style={{ background: row.color }} aria-hidden="true" />
                <span>
                  <strong>{row.label}</strong> <span className="legend-desc">— {row.desc}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="legend-note">
            Sulla mappa ogni sede è un cerchio del colore del suo stato, con alone chiaro ed etichetta; i monumenti
            hanno un cerchio scuro e l'etichetta del nome.
          </p>

          <h3 className="legend-group">Mappa</h3>
          <ul className="legend-rows">
            {mapRows.map((row) => (
              <li className="legend-row" key={row.label}>
                <span className={row.shape === "dot" ? "legend-dot" : "legend-swatch"} style={{ background: row.color }} aria-hidden="true" />
                <span>
                  <strong>{row.label}</strong> <span className="legend-desc">— {row.desc}</span>
                </span>
              </li>
            ))}
          </ul>

          <h3 className="legend-group">Vista 3D</h3>
          <p className="legend-note">
            Cinque monumenti sono modellati in 3D: <strong>Castello Estense</strong>, <strong>Cattedrale di San Giorgio</strong>,{" "}
            <strong>Palazzo dei Diamanti</strong>, <strong>Palazzo della Ragione</strong> e <strong>Palazzo Municipale</strong>. Attiva la
            vista con il pulsante <strong>3D</strong> sulla mappa e tocca un monumento per aprirne la scheda.
          </p>
        </div>
      </div>
    </div>
  );
}
