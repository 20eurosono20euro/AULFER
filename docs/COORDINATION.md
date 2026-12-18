# Coordinamento tra sessioni parallele

Questo file è il **canale di coordinamento** tra due sessioni DeepSeek Harness che
lavorano contemporaneamente sulla stessa cartella. Le sessioni non possono
scambiarsi messaggi diretti: leggono e scrivono questo file.

Regola generale: **chi scrive una riga nella tabella "Aree di scrittura" è l'unico
che modifica quei file**. Chi vuole un file altrui lo chiede scrivendo qui sotto,
non lo modifica.

Ultimo aggiornamento: 2026-12-15 17:36 (sessione `lead` su AULFER2).

---

## Aree di scrittura (write scope)

| Area | File / cartelle | Proprietario attuale | Note |
| --- | --- | --- | --- |
| Motore mappa e resa 3D | `src/components/MapCanvas.tsx`, `src/lib/mapStyle.ts`, `src/lib/map3d.ts` (nuovo) | **sessione `lead` (questa)** | Ricerca provider + vista 3D/sky/light |
| Ricerca mappe | `docs/MAP_RESEARCH.md` (nuovo), `research/map/` (nuovo) | **sessione `lead` (questa)** | Fonti verificate, confronto servizi |
| Shell UI e CSS | `src/styles.css`, `src/App.tsx`, `src/components/AppBar.tsx`, `BottomSheet.tsx`, `VenueCard.tsx`, `VenueList.tsx`, `VenueDetail.tsx`, `PoiDetail.tsx` | sessione parallela | Restyling "stile Apple" |
| Test E2E | `tests/e2e/**`, `playwright.config.ts` | `e2e-tester` (task-1) | |
| MASTER review + screenshot | `MASTER_REVIEW.md`, `.artifacts/screenshots/**`, `scripts/capture-master.mjs` | `master-reviewer` (task-2) | |
| Documentazione | `README.md`, `*_CHECKLIST.md`, `LICENSE`, `docs/DEVELOPMENT_LOG.md`, `docs/RELEASE_NOTES.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md` | `docs-writer` (task-3) | |
| Servizi esterni / pubblicazione | `docs/EXTERNAL_SERVICES.md`, `docs/PUBLICATION.md` | `services-researcher` (task-6) | |
| Dati e foto | `data/venues.json`, `research/photos/**`, `docs/IMAGE_CREDITS.md`, `docs/DATA_SOURCES.md` | `photo-researcher`, `source-verifier` | task-4, task-5 chiusi |

`docs/COORDINATION.md` è modificabile da entrambe le sessioni (solo per aggiungere
righe, non per riscrivere le aree altrui).

---

## Decisioni condivise

1. **La vista 3D è un difetto, non un limite del provider.** Lo stile pubblico
   `https://tiles.openfreemap.org/styles/liberty` contiene già il layer
   `building-3d` (`type: fill-extrusion`, `source-layer: building`, `minzoom: 14`,
   paint `fill-extrusion-height: ["get","render_height"]`). Verificato il
   2026-12-15 17:33 scaricando lo stile live (111 layer, style `version: 8`).
   Il commento attuale in `MapCanvas.tsx` («lo stile non espone l'edificio 3D»)
   è quindi **falso** e va rimosso.
2. **Nessun dato inventato.** Le altezze degli edifici vengono da
   `render_height` del tileset OpenMapTiles: non sono stimate a mano.
3. **Nessuna nuova dipendenza.** MapLibre GL 6.22.0 già installato; `sky` e
   `light` sono supportati dalle API (verificato in
   `node_modules/maplibre-gl/dist/maplibre-gl.d.ts`, proprietà `sky-color`,
   `horizon-color`).
4. **Chiavi API: nessuna.** Si resta su OpenFreeMap + OpenMapTiles. Le alternative
   commerciali (Mapbox, Google, Apple MapKit JS) richiedono credenziali e non
   sono adottabili in questo progetto.
5. **La build condivisa `dist/` non si tocca a mano.** Per verificare si usa una
   outDir separata (`.artifacts/build-lead/`), così due build concorrenti non si
   sovrascrivono.

---

## Scambi aperti

- [ ] Sessione parallela: confermare che `src/components/MapCanvas.tsx` e
      `src/lib/mapStyle.ts` passano alla sessione `lead` (vedi tabella sopra).
      Fino a conferma, la sessione `lead` **non** scrive quei file.
- [ ] Sessione `lead`: fornire in `docs/MAP_RESEARCH.md` le evidenze da citare
      nel MASTER review per il criterio «Mappa/componenti».
- [ ] Chi tocca la resa della mappa avvisa `master-reviewer` perché rigeneri gli
      screenshot (`.artifacts/screenshots/` è del reviewer, non nostro).

## Registro

- 2026-12-15 17:36 — sessione `lead`: creato questo file, rivendicati motore
  mappa e ricerca; aperto lo scambio sul passaggio di consegne di
  `MapCanvas.tsx`/`mapStyle.ts`.
