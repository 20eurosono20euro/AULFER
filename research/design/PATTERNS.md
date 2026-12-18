# PATTERNS — pattern da adottare, anti-pattern, design system, checklist

> `design-researcher` · **2026-12-16** · base: `COMPARISON.md` (osservazioni DOM/computed style, nessuna verifica visiva: **non ho input immagini**).
> Riferimenti: Apple HIG `maps/sheets/sidebars/accessibility` (markdown, 2026-12-16), Google Maps e Unipd/osservati, `research/liberty-style.json`, `src/styles.css` attuale.

## 10 pattern da adottare

**P1 — Mappa “muta”, contenuto saturo** *(Apple HIG `maps.md`)*
Desaturare la base e lasciare saturo solo ciò che è informativo (marker di stato, CTA). Da `liberty-style.json`: acqua `#9ebdff → #a8c2e6`,
prato `rgba(176,213,154,1) → #dfe8d3`, parchi `#d8e8c8 → #e2ebd6`, edifici `#dbd5cc → #e7e0d8`, secondarie `#fea → #f6efe6`, autostrade `#fc8 → #f3e3d2`,
sfondo `#f8f4f0` invariato. Marker e pill restano gli unici elementi saturi.

**P2 — Sheet a 3 snap con grip grande** *(BottomSheet.tsx già a 3 snap)*
Mantenere `peek/half/full`, ma: peek **148px** (da 168), half **52vh** (da 46), full `calc(100% - var(--nav-h) - var(--safe-b) - 12px)`;
grip con area di presa ≥44×44 (oggi è una `<button>` dentro `.sheet`), transizione **260ms cubic-bezier(.2,.8,.2,1)**, `prefers-reduced-motion` rispettato (già presente).
Lo sheet è un compito contestuale (Apple `sheets.md`), non una pagina: niente scroll infinito dentro `peek`.

**P3 — Una sola CTA primaria per scheda** *(anti-pattern Google: 5 azioni 69×68 uguali)*
In `VenueDetail`: CTA piena terracotta **“Indicazioni”** (unica), poi 2 ghost a 44×44 (Chiama, Condividi). Distanza e posti restano metadati, non azioni.

**P4 — Ricerca accessibile come campo vero** *(Google `role=search` 390×48; Affluences `role=combobox aria-autocomplete=list`)*
`input type=search` alto **48px**, raggio 14, `role=combobox`, `aria-expanded`, lista `role=listbox`/`option`, `aria-live` sul conteggio risultati; scorciatoia `/` o ⌘K su desktop (*dedotto*).

**P5 — Filtri a chip orizzontali + contatore risultati** *(Google/Apple)*
Riga chip scrollabile (`-webkit-overflow-scrolling`), chip attivo con fondo `--brick` e testo bianco, hit ≥40px, `aria-pressed`.
Filtri: **Aperto ora**, Prese elettriche, Wi‑Fi, Silenzio, Climatizzazione. Conteggio (“12 sale”) nel `.sheet-head`, aggiornato con `aria-live=polite`.

**P6 — Stato sempre testuale, mai solo colore** *(Apple/Google: “Aperto/Chiuso” + orario)*
`StatusPill` resta: dot + label breve in card, label estesa + “chiude alle HH:MM” in dettaglio. `closing-soon` = soglia 60 min,
`unknown` esplicito “Da verificare” (fiducia > finta certezza). Contrasto ≥4.5:1 sui pill (`--open #116b45` su `--open-bg #e7f4ec` è ok).

**P7 — Occupazione a livelli, non numero finto** *(Affluences: affluenza real-time)*
Se il dato è certo: “32/80 posti”. Se è stimato: barra a 4 livelli (Libero · Medio · Pieno · Saturo) + testo “stima”.
Componente dedicato `.occupancy` con barra 4 segmenti 6px, raggio 3, colori verde/ambra/rosso desaturati; mai percentuali inventate.

**P8 — Foto hero + thumb coerenti** *(Google: hero 390×240; Apple: thumb in lista)*
Hero `aspect-ratio: 16/9`, `object-fit: cover`, `loading=lazy`, `decoding=async`; thumb 62×62 raggio 12 già in `VenueCard`.
Aggiungere `background: var(--brick-soft)` come placeholder per evitare CLS; `alt` descrittivo solo sull'hero (thumb `alt=""` già corretto).

**P9 — Desktop: sidebar 400px, contenuto sotto la barra** *(Apple `sidebars.md`: extend content beneath the sidebar)*
`@media (min-width:1200px) .app { grid-template-columns: 400px minmax(0,1fr) }` (da 440). Controlli mappa e `map-status` con
`backdrop-filter: blur(12px) saturate(180%)` e fondo `rgba(255,255,255,.72)`, bordo `1px solid rgba(28,25,23,.06)`.

**P10 — Scala tipografica e densità Apple-like** *(SF Pro osservato; HIG `typography`/`layout`)*
Font di sistema invariato (`-apple-system…`), scala **11/13/15/17/22/28**, titoli ≥22 con `letter-spacing:-0.01em`, pesi 400/590,
interlinea 1.35. Icone stroke 1.5-1.75 a 20/24px, hit area ≥44. Spaziature su griglia **4/8/12/16/24/32/48**.

## 5 anti-pattern da evitare

**A1 — Mappa urlata.** Colori saturi su base e marker: la mappa compete col contenuto (Liberty default acqua `#9ebdff`, strade `#fea/#fc8`). → P1.
**A2 — Più azioni equivalenti sopra la piega.** Google mobile: 5 chip 69×68 + “Vedi altro” = nessuna priorità. → P3, max 1 CTA + 2 ghost.
**A3 — Lista tabellare senza mappa e senza stato.** Modello Unife (tabella statica, aggiornamento 15/12/2026): è esattamente il problema che il prodotto risolve; non regredire a lista pura su mobile (`peek` deve mostrare mappa + 2-3 card).
**A4 — Occupancy delegata a un'app esterna.** Unipd → Affluences: si perde identità e contesto. Il dato deve restare in-app, con fallback onesto (P7).
**A5 — Controlli che si sovrappongono al pannello.** Oggi mitigato da `--sheet-h` su `documentElement` e da `.maplibregl-ctrl-top-right { top: calc(var(--safe-t)+178px) }`:
non aggiungere FAB né altri stack; ogni nuovo controllo va agganciato a `--sheet-h`. Evitare anche testo <14px con grigio chiaro (Google footer 12px) e popover senza chiusura esplicita.

## Design system proposto

**Colori** (evoluzione dei token attuali, identità Ferrara/terracotta)

| Token | Valore | Uso |
|---|---|---|
| `--brick` | `#9a3b26` | brand, CTA primaria, chip attivo (invariato) |
| `--brick-dark` | `#7a2c1b` | pressed, testo su brick-soft |
| `--brick-soft` | `#f6eae4` | placeholder foto, hover |
| `--ink` | `#1c1917` | titoli/testo |
| `--ink-soft` | `#433b35` | testo secondario |
| `--muted` | `#6f655e` | metadati (≥4.5:1 su `--paper`) |
| `--line` | `#e7ded7` | hairline |
| `--paper` | `#faf7f4` | fondo app |
| `--surface` | `#ffffff` | card/sheet |
| `--map-paper` | `#f8f4f0` | sfondo mappa (da Liberty) |
| `--map-water` | `#a8c2e6` | acqua desaturata |
| `--map-green` | `#e2ebd6` | parchi/prato |
| `--map-building` | `#e7e0d8` | edifici / fill-extrusion |
| `--open/-bg` | `#116b45` / `#e7f4ec` | aperto |
| `--soon/-bg` | `#8a5a00` / `#fdf2da` | chiude presto |
| `--closed/-bg` | `#6b625c` / `#efeae5` | chiuso |
| `--unknown/-bg` | `#4c5566` / `#eceff4` | da verificare |
| `--glass` | `rgba(255,255,255,.72)` | controlli mappa su blur |

**Tipografia**: sistema (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto`) · display 28/34 590 · titolo 22/28 590 · body 15/22 400 ·
meta 13/18 400 · micro 11/14 500 tracking +.02em (label maiuscole) · tabular-nums per orari e posti.

**Spaziature**: 4 · 8 · 12 · 16 · 24 · 32 · 48; padding sheet 16 orizzontale, 12 verticale; gap card 12.
**Raggi**: `--radius-sm:10px` (pill, input), `--radius:14px` (card, sheet), `--radius-lg:20px` (hero, pannelli), pill `999px`.
**Ombre** (più discrete delle attuali): `--shadow-1: 0 1px 2px rgba(28,25,23,.06), 0 4px 14px rgba(28,25,23,.06)`;
`--shadow-2: 0 2px 8px rgba(28,25,23,.08), 0 18px 40px rgba(28,25,23,.14)`; sheet: `0 -1px 0 var(--line), 0 -12px 32px rgba(28,25,23,.10)`.
**Vetro/controlli**: `background: var(--glass)`, `backdrop-filter: blur(12px) saturate(180%)`, bordo `1px solid rgba(28,25,23,.06)`, raggio 14.
**Motion**: 160ms (hover/pressed, `ease-out`), 220ms (pill/filtri, `cubic-bezier(.2,.7,.3,1)`), 260-280ms (sheet/snap, `cubic-bezier(.2,.8,.2,1)`);
niente animazioni su `transform` dei marker oltre l'opacità; rispetto di `prefers-reduced-motion`.

## Checklist estetica 1–10 per il MASTER (soglia: 8/10)

| # | Criterio misurabile | Peso |
|---|---|---|
| 1 | Base mappa desaturata: acqua `#a8c2e6`, verde `#e2ebd6`, edifici `#e7e0d8`, zero colori >70% saturazione fuori dai marker | 1 |
| 2 | Un solo accento saturo per schermata (brick): CTA o stato attivo, non entrambi | 1 |
| 3 | Controlli mappa con fondo vetro (`blur 12px`), ombra `--shadow-1`, raggio 14 | 1 |
| 4 | Tap target ≥44×44 misurati su DOM (non solo CSS) | 1 |
| 5 | Controlli mappa mai sopra `--sheet-h` (verifica a 3 snap × 3 viewport) | 1 |
| 6 | Sheet: 3 snap funzionanti, grip ≥44, transizione 260ms, nessun salto >8px di layout | 1 |
| 7 | Contrasto ≥4.5:1 su testo <18px e ≥3:1 su icone/pill | 1 |
| 8 | Scala tipografica = set chiuso {11,13,15,17,22,28}; nessun font-size fuori scala | 1 |
| 9 | Griglia spaziature 4/8/12/16/24/32/48; radius solo {10,14,20,999} | 1 |
| 10 | Stato leggibile senza colore (label testuale) e con orario relativo | 1 |
| 11 | Foto: hero 16:9 senza CLS, thumb 62×62; placeholder brick-soft | 1 |
| 12 | Desktop: sidebar 380-420px, contenuto mappa visibile sotto i controlli | 1 |

**Come usarla**: 10/10 = pronto; 8–9 = restyling approvabile con note; ≤7 = non pubblicare. Le voci 4, 5, 7 si verificano su DOM
(`getBoundingClientRect`, `getComputedStyle`, rapporto di contrasto calcolato), non a occhio.

## Note di metodo

- Le misure citate sono **osservate** su Chromium headless il 2026-12-16; le indicazioni di resa visiva sono **dedotte**.
- Non ho potuto confrontare screenshot né valutare fotogrammetria/3D di Apple o Google: **nessuna verifica visiva è stata fatta**.
- Material 3 e le app native non sono state osservate: non sono citate come fonte.