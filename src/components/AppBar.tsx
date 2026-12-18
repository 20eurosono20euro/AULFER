import { useLayoutEffect, useRef } from "react";
import type { VenueCategory } from "../types";
import { CATEGORY_LABELS } from "../data/dataset";
import { BrandMark, SearchIcon } from "./icons";

export interface Filters {
  query: string;
  categories: VenueCategory[];
  onlyOpen: boolean;
}

const ALL: VenueCategory[] = ["biblioteca", "dipartimento", "sede-esterna"];

export function AppBar(props: {
  filters: Filters;
  onChange: (next: Filters) => void;
  resultCount: number;
  /** Sulla tab "Aperto" il filtro "Aperto ora" e implicito: il chip non serve. */
  hideOnlyOpen?: boolean;
}) {
  const { filters, onChange, resultCount, hideOnlyOpen = false } = props;
  const headerRef = useRef<HTMLElement | null>(null);

  // L altezza reale dell intestazione (che cambia con font, lingua e larghezza)
  // guida il posizionamento dei controlli della mappa: nessun valore fisso.
  useLayoutEffect(() => {
    const element = headerRef.current;
    if (!element) return;
    const apply = () => {
      const height = Math.round(element.getBoundingClientRect().height);
      if (height > 0) document.documentElement.style.setProperty("--header-h", height + "px");
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(element);
    window.addEventListener("resize", apply);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", apply);
    };
  }, []);

  const toggleCategory = (category: VenueCategory) => {
    const active = filters.categories.includes(category);
    const next = active ? filters.categories.filter((item) => item !== category) : [...filters.categories, category];
    onChange({ ...filters, categories: next.length === 0 ? [] : next });
  };

  return (
    <header className="appbar" ref={headerRef}>
      <div className="brand">
        <BrandMark size={34} />
        <div className="brand-text">
          <span className="brand-title">Ferrara Study Map</span>
          <span className="brand-sub">Sale studio · {resultCount === 1 ? "1 luogo" : resultCount + " luoghi"}</span>
        </div>
      </div>

      <label className="search">
        <SearchIcon size={18} />
        <span className="sr-only">Cerca una sala studio, una biblioteca o un indirizzo</span>
        <input
          type="search"
          value={filters.query}
          onChange={(event) => onChange({ ...filters, query: event.target.value })}
          placeholder="Cerca aula, biblioteca, via…"
          autoComplete="off"
          enterKeyHint="search"
        />
        {filters.query ? (
          <button className="search-clear" type="button" onClick={() => onChange({ ...filters, query: "" })} aria-label="Cancella la ricerca">
            ×
          </button>
        ) : null}
      </label>

      <div
        className="chips"
        role="group"
        aria-label="Filtri"
        // Su schermi stretti (orizzontale) la riga scorre: la rotella del mouse
        // scorre in orizzontale invece di ignorare la riga.
        onWheel={(event) => {
          const row = event.currentTarget;
          if (row.scrollWidth > row.clientWidth + 1) row.scrollLeft += event.deltaY;
        }}
      >
        <button
          className="chip"
          type="button"
          aria-pressed={filters.categories.length === 0 && (hideOnlyOpen || !filters.onlyOpen)}
          onClick={() => onChange({ ...filters, categories: [], onlyOpen: false })}
        >
          Tutti
        </button>
        {hideOnlyOpen ? null : (
          <button
            className="chip"
            type="button"
            aria-pressed={filters.onlyOpen}
            onClick={() => onChange({ ...filters, onlyOpen: !filters.onlyOpen })}
          >
            <span className="dot" style={{ background: "var(--open)" }} aria-hidden="true" />
            Aperto ora
          </button>
        )}
        {ALL.map((category) => (
          <button
            key={category}
            className="chip"
            type="button"
            aria-pressed={filters.categories.includes(category)}
            onClick={() => toggleCategory(category)}
          >
            {CATEGORY_LABELS[category]}
          </button>
        ))}
      </div>
    </header>
  );
}
