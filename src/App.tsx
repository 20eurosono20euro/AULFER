import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Poi, VenueCategory } from "./types";
import { pois, venues } from "./data/dataset";
import { getStatus, nextOpeningKey, type Status } from "./lib/hours";
import { distanceMeters, type LatLng } from "./lib/geo";
import { currentRoute, navigate, subscribe, type Route } from "./lib/router";
import {
  applyResolvedTheme,
  applyThemeMode,
  resolveTheme,
  saveThemeMode,
  storedThemeMode,
  watchSystemTheme,
  type ResolvedTheme,
  type ThemeMode,
} from "./lib/theme";
import { formatInteger } from "./lib/format";
import { AppBar, type Filters } from "./components/AppBar";
import { BottomSheet, type Snap } from "./components/BottomSheet";
import { MapCanvas } from "./components/MapCanvas";
import { LegendDialog } from "./components/LegendDialog";
import { PoiDetail } from "./components/PoiDetail";
import { VenueDetail } from "./components/VenueDetail";
import { VenueList, type VenueListItem } from "./components/VenueList";
import { ClockIcon, InfoIcon, LocateIcon, MapIcon } from "./components/icons";
import { InfoPage } from "./pages/InfoPage";
import { AdminPage } from "./pages/AdminPage";

/** Normalizza per la ricerca: minuscole e senza accenti ("universita" trova "Università"). */
function foldSearch(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function routeTab(route: Route): "mappa" | "aperto" | "info" | "admin" {
  if (route.name === "admin") return "admin";
  if (route.name === "sede") return "mappa";
  return route.name;
}

/**
 * Punto di partenza del foglio: sui telefoni bassi si apre su una sola scheda
 * (la mappa resta protagonista), su schermi piu alti e sul layout a colonna
 * si apre a meta. Il valore persevera finche l utente non lo cambia.
 */
function initialSnap(): Snap {
  if (typeof window === "undefined") return "peek";
  // In overlay il foglio parte da peek: la mappa resta protagonista a ogni altezza
  // (a 390x844: 320 px di mappa visibile). Si allarga con il chip o la maniglia.
  const side = window.matchMedia("(min-width: 760px), (orientation: landscape) and (max-height: 620px)").matches;
  return side ? "half" : "peek";
}

export function App() {
  const [route, setRoute] = useState<Route>(() => currentRoute());
  const [now, setNow] = useState(() => new Date());
  const [filters, setFilters] = useState<Filters>({ query: "", categories: [], onlyOpen: false });
  const [snap, setSnap] = useState<Snap>(() => initialSnap());
  const [selectedPoi, setSelectedPoi] = useState<Poi | null>(null);
  // Legenda della mappa: dialogo con i colori di segnaposto/aree e i monumenti 3D.
  const [legendOpen, setLegendOpen] = useState(false);
  const openLegend = useCallback(() => setLegendOpen(true), []);
  const closeLegend = useCallback(() => setLegendOpen(false), []);
  // Da quale elenco si e aperta la scheda: chiudendola si torna li (mappa o Aperto).
  const [returnTab, setReturnTab] = useState<"mappa" | "aperto">("mappa");
  const [user, setUser] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [askLocation, setAskLocation] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string; ms: number } | null>(null);
  const [mapState, setMapState] = useState<"loading" | "ready" | "error">("loading");
  const [mapKey, setMapKey] = useState(0);
  const [slowMap, setSlowMap] = useState(false);
  // Tema: automatico dal dispositivo (predefinito) oppure forzato dalla pagina Info.
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => storedThemeMode());
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => resolveTheme(storedThemeMode()));
  const themeMounted = useRef(false);

  useEffect(() => subscribe(() => setRoute(currentRoute())), []);

  // Tema: applica la modalita scelta (auto/chiaro/scuro) e, in automatico,
  // ascolta i cambi del tema di sistema; la scelta esplicita resta in localStorage.
  useEffect(() => {
    const resolved = applyThemeMode(themeMode);
    saveThemeMode(themeMode);
    setResolvedTheme(resolved);
    if (themeMode !== "auto") return;
    return watchSystemTheme((next) => {
      applyResolvedTheme(next);
      setResolvedTheme(next);
    });
  }, [themeMode]);

  // Cambiando il tema risolto la mappa viene ricreata con lo stile chiaro o
  // scuro (e la scena 3D con cielo/luce/edifici del tema).
  useEffect(() => {
    if (!themeMounted.current) {
      themeMounted.current = true;
      return;
    }
    setMapState("loading");
    setSlowMap(false);
    setMapKey((value) => value + 1);
  }, [resolvedTheme]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.ms);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Se il caricamento dura piu di 5 secondi (rete lenta) lo si dice all utente,
  // senza bloccare nulla: il credito dati resta nell avviso; a 8 s senza tessere
  // arriva l avviso di errore con «Riprova» (watchdog in MapCanvas).
  useEffect(() => {
    if (mapState !== "loading") {
      setSlowMap(false);
      return;
    }
    const timer = window.setTimeout(() => setSlowMap(true), 5000);
    return () => window.clearTimeout(timer);
  }, [mapState]);

  // Se la connessione torna mentre la mappa e in errore, si riprova da soli
  // (oltre al pulsante «Riprova»): l utente non deve ricaricare la pagina.
  useEffect(() => {
    if (mapState !== "error") return;
    const onOnline = () => {
      setMapState("loading");
      setMapKey((value) => value + 1);
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [mapState]);

  // Durata configurabile: i messaggi brevi restano 2,8 s; il suggerimento sui
  // gesti 3D resta 6 s (leggibile anche mentre la mappa si inclina su device lenti).
  const showToast = useCallback((text: string, ms = 2800) => setToast({ id: Date.now(), text, ms }), []);

  const tab = routeTab(route);
  const detailId = route.name === "sede" ? route.id : null;
  const detailVenue = detailId ? venues.find((venue) => venue.id === detailId) ?? null : null;

  const statuses = useMemo(() => {
    const map = new Map<string, Status>();
    for (const venue of venues) map.set(venue.id, getStatus(venue.hours, now));
    return map;
  }, [now]);

  const statusKinds = useMemo(() => {
    const map = new Map<string, Status["kind"]>();
    for (const [id, status] of statuses) map.set(id, status.kind);
    return map;
  }, [statuses]);

  // Categorie e ricerca valgono su entrambe le tab (prima sulla tab "Aperto"
  // i chip erano inerti ma restavano attivi al ritorno su "Mappa").
  // "Aperto" mostra gli aperti e, sotto, i chiusi; "Mappa" mostra tutto o,
  // con il chip "Aperto ora", solo gli aperti.
  const filtered = useMemo(() => {
    const query = foldSearch(filters.query.trim());
    const list: VenueListItem[] = [];
    for (const venue of venues) {
      const status = statuses.get(venue.id);
      if (!status) continue;
      if (filters.categories.length > 0 && !filters.categories.includes(venue.category)) continue;
      if (query) {
        const categoryWords = venue.category === "sede-esterna" ? "sede esterna" : venue.category;
        // "aula", "sala", "studio" sono sinonimi di "sale studio" (placeholder);
        // "universita" trova l ente anche senza accento; categorie e vie cercabili.
        const haystack = foldSearch(
          [venue.name, venue.shortName, venue.address.street, venue.operator, categoryWords, venue.id, "aula sala studio posti"].join(" "),
        );
        if (!haystack.includes(query)) continue;
      }
      list.push({
        venue,
        status,
        distance: user ? distanceMeters(user, venue.geo) : null,
      });
    }
    if (user) {
      list.sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));
    } else {
      const order: Record<VenueCategory, number> = { biblioteca: 0, dipartimento: 1, "sede-esterna": 2, altro: 3 };
      list.sort((a, b) => order[a.venue.category] - order[b.venue.category] || a.venue.name.localeCompare(b.venue.name, "it"));
    }
    return list;
  }, [filters, statuses, user]);

  const openNow = useMemo(
    () => filtered.filter((item) => item.status.kind === "open" || item.status.kind === "closing-soon"),
    [filtered],
  );
  // In «Aperto adesso» le sedi chiuse si leggono in ordine di riapertura: prima
  // chi riapre prima (chiave ISO data+ora), in fondo quelle senza una data
  // prevista (orari da verificare, nessuna apertura nei prossimi 21 giorni) che
  // restano nell ordine originale.
  const closedNow = useMemo(() => {
    const list = filtered.filter((item) => item.status.kind !== "open" && item.status.kind !== "closing-soon");
    const keyed = list.map((item, index) => ({
      item,
      index,
      key: item.status.kind === "closed" ? nextOpeningKey(item.venue.hours, now) : null,
    }));
    keyed.sort((a, b) => {
      if (a.key && b.key) return a.key.localeCompare(b.key) || a.index - b.index;
      if (a.key) return -1;
      if (b.key) return 1;
      return a.index - b.index;
    });
    return keyed.map((entry) => entry.item);
  }, [filtered, now]);
  // Elenco effettivamente mostrato: su "Mappa" il chip "Aperto ora" restringe
  // agli aperti; su "Aperto" la lista e gestita sopra (aperti + chiusi).
  const shown = tab === "aperto" ? filtered : filters.onlyOpen ? openNow : filtered;
  // Posti e conteggio seguono l elenco effettivamente mostrato (prima il
  // sottotitolo restava «18 luoghi · 1.635 posti» anche con i filtri attivi).
  const shownSeats = useMemo(() => shown.reduce((sum, item) => sum + (item.venue.seatsTotal ?? 0), 0), [shown]);
  // Ricerca o filtri attivi: con un elenco vuoto lo stato vuoto offre il
  // pulsante «Azzera ricerca e filtri» (anche sulla tab Aperto).
  const filtersActive = filters.query.trim() !== "" || filters.categories.length > 0 || filters.onlyOpen;
  const resetFilters = useCallback(() => setFilters({ query: "", categories: [], onlyOpen: false }), []);

  const selectedId = detailId;

  const openVenue = useCallback(
    (id: string) => {
      setReturnTab(tab === "aperto" ? "aperto" : "mappa");
      navigate("sede/" + id);
    },
    [tab],
  );

  const closeDetail = useCallback(() => {
    navigate(returnTab);
  }, [returnTab]);

  const onSelectFromMap = useCallback(
    (id: string) => {
      if (id.startsWith("poi:")) {
        const poi = pois.find((item) => item.id === id.slice(4)) ?? null;
        setSelectedPoi(poi);
        return;
      }
      setSelectedPoi(null);
      setReturnTab("mappa");
      navigate("sede/" + id);
    },
    [],
  );

  const locate = () => {
    if (!("geolocation" in navigator)) {
      showToast("Questo browser non supporta la geolocalizzazione");
      return;
    }
    setAskLocation(false);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUser({ lat: position.coords.latitude, lng: position.coords.longitude });
        setLocating(false);
        showToast("Posizione rilevata: le distanze sono ora in ordine di vicinanza");
      },
      (error) => {
        setLocating(false);
        showToast(
          error.code === error.PERMISSION_DENIED
            ? "Permesso negato: puoi riattivarlo dalle impostazioni del browser"
            : "Posizione non disponibile, riprova tra poco",
        );
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 120_000 },
    );
  };

  const requestLocate = () => {
    if (user) {
      locate();
      return;
    }
    setAskLocation(true);
  };


  if (tab === "admin") {
    return <AdminPage onClose={() => navigate("mappa")} />;
  }

  const clock = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);

  return (
    <div className="app" data-snap={snap} data-tab={tab} data-map={mapState}>
      {!detailVenue && tab !== "info" ? (
        <h1 className="sr-only">Ferrara Study Map — sale studio e biblioteche di Ferrara</h1>
      ) : null}
      <div className="map-pane">
        <MapCanvas
          key={mapKey + "-" + resolvedTheme}
          venues={venues}
          statuses={statusKinds}
          pois={pois}
          selectedId={selectedId}
          userPosition={user}
          locating={locating}
          theme={resolvedTheme}
          onSelect={onSelectFromMap}
          onLocate={requestLocate}
          onState={(state) => setMapState(state)}
          onThreeDChange={(enabled) => {
            // Attivando il 3D in verticale, se il foglio e a meta si riduce a peek:
            // la mappa inclinata resta cosi visibile e protagonista.
            if (!enabled) return;
            const side = window.matchMedia("(min-width: 760px), (orientation: landscape) and (max-height: 620px)").matches;
            if (!side && snap === "half") setSnap("peek");
            showToast("Vista 3D attiva: ruota con due dita o Ctrl + trascina", 6000);
          }}
          onLandmarksUnavailable={() => showToast("Monumenti 3D non disponibili: la mappa resta in 3D con gli edifici.", 4500)}
          onLegend={openLegend}
        />
        {mapState === "loading" ? (
          <div className="map-status" role="status">
            <span>{slowMap ? "Caricamento lento della mappa…" : "Caricamento della mappa…"}</span>
            <span className="map-status-credit">
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a> ·{" "}
              <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> ·{" "}
              <a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a>
            </span>
          </div>
        ) : null}
        {mapState === "error" ? (
          <div className="map-status" role="alert">
            <span>Mappa non disponibile: controlla la connessione.</span>
            <span className="map-status-credit">
              Dati:{" "}
              <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a> ·{" "}
              <a href="https://openmaptiles.org/" target="_blank" rel="noopener noreferrer">OpenMapTiles</a> ·{" "}
              <a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a>
            </span>
            <button
              className="map-status-retry"
              type="button"
              onClick={() => {
                setMapState("loading");
                setMapKey((value) => value + 1);
              }}
            >
              Riprova
            </button>
          </div>
        ) : null}
        {selectedPoi && tab === "mappa" ? <PoiDetail poi={selectedPoi} onClose={() => setSelectedPoi(null)} /> : null}
        {toast ? (
          <div className="toast" role="status" key={toast.id}>
            {toast.text}
          </div>
        ) : null}
      </div>

      <div className="panel">
        {tab === "info" ? (
          <InfoPage themeMode={themeMode} onThemeMode={setThemeMode} resolvedTheme={resolvedTheme} />
        ) : (
          <>
            <AppBar filters={filters} onChange={setFilters} hideOnlyOpen={tab === "aperto"} />
            <BottomSheet
              snap={snap}
              onSnap={setSnap}
              title={tab === "aperto" ? "Aperto adesso" : "Dove studiare"}
              subtitle={
                tab === "aperto"
                  ? (openNow.length === 1 ? "1 sede aperta" : openNow.length + " sedi aperte") + " · " + clock
                  : (shown.length === 1 ? "1 luogo" : shown.length + " luoghi") + " · " + formatInteger(shownSeats) + " posti"
              }
            >
              {tab === "aperto" ? (
                openNow.length > 0 ? (
                  <>
                    <VenueList items={openNow} onOpen={openVenue} emptyTitle="" emptyText="" />
                    {closedNow.length > 0 ? (
                      <>
                        <h3 className="section-title" style={{ marginTop: 16 }}>Chiuse o da verificare</h3>
                        <VenueList items={closedNow} onOpen={openVenue} emptyTitle="" emptyText="" showNextOpen />
                      </>
                    ) : null}
                  </>
                ) : filtered.length === 0 ? (
                  // Ricerca o filtri attivi che non trovano nulla: si resta su
                  // «Aperto» e si può azzerare tutto con un tocco.
                  <VenueList
                    items={[]}
                    onOpen={openVenue}
                    emptyTitle="Nessun risultato"
                    emptyText="Prova a cambiare i filtri o a cercare per indirizzo."
                    onReset={filtersActive ? resetFilters : undefined}
                  />
                ) : (
                  // Nessuna sede aperta in questo momento: messaggio compatto e,
                  // subito sotto, l elenco delle sedi chiuse o da verificare.
                  <>
                    <VenueList
                      items={[]}
                      onOpen={openVenue}
                      compact
                      emptyTitle="Nessuna sede aperta in questo momento"
                      emptyText="Le sedi chiuse o da verificare sono qui sotto, in ordine di riapertura."
                    />
                    <h3 className="section-title" style={{ marginTop: 8, marginBottom: 4 }}>Chiuse o da verificare</h3>
                    <VenueList items={closedNow} onOpen={openVenue} emptyTitle="" emptyText="" showNextOpen />
                  </>
                )
              ) : (
                <>
                  <VenueList
                    items={shown}
                    onOpen={openVenue}
                    emptyTitle="Nessun risultato"
                    emptyText="Prova a cambiare i filtri o a cercare per indirizzo."
                    onReset={shown.length === 0 && filtersActive ? resetFilters : undefined}
                  />
                </>
              )}
            </BottomSheet>
          </>
        )}

        <nav className="tabbar" aria-label="Sezioni principali">
          <button className="tab" type="button" aria-current={tab === "mappa" ? "page" : undefined} onClick={() => navigate("mappa")}>
            <MapIcon size={22} />
            Mappa
          </button>
          <button className="tab" type="button" aria-current={tab === "aperto" ? "page" : undefined} onClick={() => navigate("aperto")}>
            <ClockIcon size={22} />
            Aperto
          </button>
          <button className="tab" type="button" aria-current={tab === "info" ? "page" : undefined} onClick={() => navigate("info")}>
            <InfoIcon size={22} />
            Info
          </button>
        </nav>
      </div>

      {detailVenue ? (
        <VenueDetail
          venue={detailVenue}
          now={now}
          onClose={closeDetail}
          onToast={showToast}
        />
      ) : null}

      {askLocation ? (
        <div className="consent" role="dialog" aria-modal="true" aria-labelledby="consent-title">
          <div className="consent-card">
            <div className="row" style={{ gap: 10 }}>
              <span className="icon-btn" aria-hidden="true"><LocateIcon size={20} /></span>
              <div>
                <h2 id="consent-title" style={{ fontSize: "1rem" }}>Usare la tua posizione?</h2>
                <p className="small muted">Serve solo a ordinare le sedi per distanza e a mostrare il punto blu sulla mappa.</p>
              </div>
            </div>
            <p className="tiny muted" style={{ marginTop: 10 }}>
              La posizione non viene inviata ai nostri server né salvata: resta nel dispositivo e decade chiudendo la pagina.
            </p>
            <div className="actions">
              <button className="btn btn-primary" type="button" onClick={locate}>Consenti</button>
              <button className="btn" type="button" onClick={() => setAskLocation(false)}>Non ora</button>
            </div>
          </div>
        </div>
      ) : null}

      {legendOpen ? <LegendDialog theme={resolvedTheme} onClose={closeLegend} /> : null}

      <span className="sr-only" aria-live="polite">
        {openNow.length} sedi aperte su {filtered.length}
      </span>
    </div>
  );
}
