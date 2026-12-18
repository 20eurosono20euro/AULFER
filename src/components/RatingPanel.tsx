import { useEffect, useState } from "react";
import { ApiError, fetchRating, sendRating, type RatingSummary } from "../lib/api";
import { formatRating } from "../lib/format";
import { StarIcon } from "./icons";

export function RatingPanel({ venueId }: { venueId: string }) {
  const [summary, setSummary] = useState<RatingSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState(5);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchRating(venueId)
      .then((data) => {
        if (!alive) return;
        setSummary(data);
        setDraft(data.mine ?? 5);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!alive) return;
        setError(err instanceof ApiError ? err.message : "Valutazioni non disponibili.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [venueId]);

  const submit = () => {
    setSaving(true);
    setSaved(false);
    sendRating(venueId, draft)
      .then((data) => {
        setSummary(data);
        setDraft(data.mine ?? draft);
        setSaved(true);
        setError(null);
        window.setTimeout(() => setSaved(false), 2600);
      })
      .catch((err: unknown) => {
        setError(err instanceof ApiError ? err.message : "Non è stato possibile salvare la valutazione.");
      })
      .finally(() => setSaving(false));
  };

  const average = summary && summary.average !== null ? formatRating(summary.average) : null;
  const count = summary ? summary.count : 0;

  return (
    <section className="section" aria-labelledby="rating-title">
      <h2 className="section-title" id="rating-title">Valutazione della community</h2>
      {loading ? <p className="small muted">Caricamento delle valutazioni…</p> : null}
      {!loading && error && !summary ? (
        <div className="notice">
          <StarIcon size={16} />
          <div>
            <strong>Valutazioni non disponibili.</strong>
            <p>{error} Puoi comunque consultare orari e servizi verificati.</p>
          </div>
        </div>
      ) : null}
      {average !== null ? (
        <>
          <div className="rating-scale">
            <span className="rating-value">{average}</span>
            <span className="rating-max">su 10</span>
          </div>
          <div className="rating-bar" aria-hidden="true">
            <span style={{ width: Math.max(2, Math.min(100, (summary && summary.average ? summary.average : 0) * 10)) + "%" }} />
          </div>
          <p className="small muted" style={{ marginTop: 6 }}>
            {count === 1 ? "1 valutazione" : count + " valutazioni"} · media aritmetica dei voti espressi dagli utenti
          </p>
        </>
      ) : null}
      {!loading && !error && average === null ? (
        <p className="small muted">Nessuna valutazione ancora. Puoi essere il primo a lasciarne una.</p>
      ) : null}

      <label className="field">
        <span className="lbl">Il tuo voto: <strong className="mono">{formatRating(draft)}</strong> su 10</span>
        <input
          type="range"
          min={0}
          max={10}
          step={0.5}
          value={draft}
          onChange={(event) => setDraft(Number(event.target.value))}
          aria-valuetext={formatRating(draft) + " su 10"}
          disabled={saving}
        />
      </label>
      <div className="actions">
        <button className="btn btn-primary" type="button" onClick={submit} disabled={saving}>
          <StarIcon size={17} />
          {saving ? "Salvataggio…" : summary && summary.mine !== null ? "Aggiorna il tuo voto" : "Invia il voto"}
        </button>
        {saved ? <span className="small" style={{ alignSelf: "center", color: "var(--open)" }}>Voto salvato</span> : null}
      </div>
      {error && summary ? <p className="tiny" style={{ color: "var(--brick-dark)", marginTop: 8 }}>{error}</p> : null}
      <p className="tiny muted" style={{ marginTop: 8 }}>
        Un voto per dispositivo, senza registrazione. Non chiediamo dati personali: il voto è anonimo e conserviamo solo un hash tecnico del
        dispositivo (con sale) per impedire voti duplicati e permetterti di modificare il tuo voto. L&apos;indirizzo IP non viene mai salvato in
        chiaro: resta solo un hash temporaneo (24 ore) per il limite di frequenza.
      </p>
    </section>
  );
}
