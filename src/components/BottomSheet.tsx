import { useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

export type Snap = "peek" | "half" | "full";

/**
 * Altezze del foglio (solo layout a sovrapposizione).
 * - peek: almeno una scheda intera, la mappa resta protagonista;
 * - half: ~52vh ma mai a coprire i controlli della mappa (garantisce 122 px
 *   di striscia sotto l intestazione, qualunque sia l altezza dello schermo);
 * - full: tutto lo spazio tra intestazione e barra di navigazione.
 */
const HEIGHTS: Record<Snap, string> = {
  peek: "clamp(196px, 38vh, 232px)",
  half: "min(52vh, calc(100% - var(--nav-h) - var(--safe-b) - var(--header-h, 168px) - 122px))",
  full: "calc(100% - var(--nav-h) - var(--safe-b) - var(--header-h, 168px))",
};

/** Altezze reali degli snap nella viewport corrente (stesse formule del CSS). */
function currentSnapHeights(): Record<Snap, number> {
  const vh = window.innerHeight;
  const tabbar = document.querySelector(".tabbar")?.getBoundingClientRect().height ?? 62;
  const header = document.querySelector(".appbar")?.getBoundingClientRect().height ?? 168;
  return {
    peek: Math.min(232, Math.max(196, vh * 0.38)),
    half: Math.min(vh * 0.52, vh - tabbar - header - 122),
    full: vh - tabbar - header,
  };
}

export function BottomSheet(props: {
  snap: Snap;
  onSnap: (snap: Snap) => void;
  title: string;
  subtitle: string | null;
  children: ReactNode;
}) {
  const { snap, onSnap, title, subtitle, children } = props;
  const [dragging, setDragging] = useState(false);
  const [offset, setOffset] = useState(0);
  const drag = useRef<{ startY: number; startSnap: Snap } | null>(null);
  // Il valore vivo del trascinamento sta in un ref: pointerup puo arrivare
  // prima che React abbia applicato l ultimo setOffset, e usare lo stato
  // farebbe finire il trascinamento sempre sullo snap di partenza.
  const offsetRef = useRef(0);
  const movedRef = useRef(false);
  const suppressClickRef = useRef(false);
  const sheetRef = useRef<HTMLElement | null>(null);

  // useLayoutEffect: l altezza del foglio (e le variabili per i controlli della
  // mappa) devono aggiornarsi nello stesso frame del cambio di snap, senza
  // sfarfallii ne finestre in cui i controlli risultano ancora scoperti.
  useLayoutEffect(() => {
    const element = sheetRef.current;
    if (!element) return;
    element.style.setProperty("--sheet-h", HEIGHTS[snap]);
    // La variabile vive anche sulla radice: così i controlli della mappa
    // possono restare sopra il pannello senza sovrapporsi.
    document.documentElement.style.setProperty("--sheet-h", HEIGHTS[snap]);
  }, [snap]);

  const onPointerDown = (event: ReactPointerEvent) => {
    if (event.button !== 0) return;
    drag.current = { startY: event.clientY, startSnap: snap };
    offsetRef.current = 0;
    movedRef.current = false;
    suppressClickRef.current = false;
    setDragging(true);
    setOffset(0);
    (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    if (!drag.current) return;
    event.preventDefault();
    const delta = drag.current.startY - event.clientY;
    offsetRef.current = delta;
    if (Math.abs(delta) > 6) movedRef.current = true;
    setOffset(delta);
  };

  const finishDrag = () => {
    if (!drag.current) return;
    const base = sheetRef.current ? sheetRef.current.getBoundingClientRect().height : 300;
    const target = base + offsetRef.current;
    const heights = currentSnapHeights();
    const midFullHalf = (heights.full + heights.half) / 2;
    const midHalfPeek = (heights.half + heights.peek) / 2;
    const next: Snap = target > midFullHalf ? "full" : target > midHalfPeek ? "half" : "peek";
    if (movedRef.current) {
      // Un trascinamento non e un clic: il click che segue (se arriva) non deve
      // cambiare di nuovo lo snap.
      suppressClickRef.current = true;
    }
    drag.current = null;
    offsetRef.current = 0;
    movedRef.current = false;
    setDragging(false);
    setOffset(0);
    onSnap(next);
  };

  const onGripClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    onSnap(snap === "full" ? "half" : snap === "half" ? "full" : "half");
  };

  const style = offset !== 0 ? { transform: "translateY(" + -offset + "px)", transition: "none" } : undefined;

  return (
    <section
      className={"sheet" + (dragging ? " dragging" : "")}
      ref={sheetRef}
      style={style}
      aria-label={title}
    >
      <button
        className="sheet-grip"
        type="button"
        aria-label={snap === "full" ? "Riduci il pannello" : "Espandi il pannello"}
        aria-controls="sheet-body"
        aria-expanded={snap === "full"}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onClick={onGripClick}
      >
        <span />
      </button>
      <div className="sheet-head">
        <div className="brand-text">
          <h2>{title}</h2>
          {subtitle ? <span className="sheet-count">{subtitle}</span> : null}
        </div>
        <button
          className="chip sheet-toggle"
          type="button"
          onClick={() => onSnap(snap === "full" ? "peek" : "full")}
          aria-expanded={snap === "full"}
          aria-controls="sheet-body"
        >
          {snap === "full" ? "Riduci" : "Espandi"}
        </button>
      </div>
      <div className="sheet-body" id="sheet-body">{children}</div>
    </section>
  );
}
