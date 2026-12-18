import { useState } from "react";
import { ApiError, sendReport } from "../lib/api";
import { AlertIcon } from "./icons";

export function ReportForm({ venueId, venueName }: { venueId: string | null; venueName: string | null }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (message.trim().length < 10) {
      setError("Scrivi almeno una frase (10 caratteri) per descrivere il problema.");
      return;
    }
    setState("sending");
    setError(null);
    sendReport({ venueId, message: message.trim(), contact: contact.trim() || null })
      .then(() => {
        setState("done");
        setMessage("");
        setContact("");
      })
      .catch((err: unknown) => {
        setState("idle");
        setError(err instanceof ApiError ? err.message : "Invio non riuscito, riprova più tardi.");
      });
  };

  if (state === "done") {
    return (
      <section className="section">
        <h2 className="section-title">Segnala un problema</h2>
        <div className="notice" style={{ background: "var(--open-bg)", color: "var(--open)" }}>
          <AlertIcon size={16} />
          <div>
            <strong>Segnalazione registrata.</strong>
            <p>Grazie: verrà controllata prima di aggiornare gli orari o i servizi{venueName ? " di " + venueName : ""}.</p>
          </div>
        </div>
        <div className="actions">
          <button className="btn" type="button" onClick={() => setState("idle")}>Invia un&apos;altra segnalazione</button>
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <h2 className="section-title">Segnala un problema</h2>
      {!open ? (
        <>
          <p className="small muted">Orari cambiati, sala chiusa, servizio non più disponibile? Scrivilo qui: la segnalazione viene verificata sulla fonte ufficiale prima di modificare i dati.</p>
          <div className="actions">
            <button className="btn" type="button" onClick={() => setOpen(true)}>
              <AlertIcon size={17} />
              Apri il modulo
            </button>
          </div>
        </>
      ) : (
        <form onSubmit={submit} noValidate>
          <label className="field">
            <span className="lbl">Cosa non è più corretto?</span>
            <textarea
              value={message}
              maxLength={1200}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Esempio: il 15 gennaio la sala era chiusa anche se risultava aperta."
              required
            />
          </label>
          <label className="field">
            <span className="lbl">Contatto facoltativo (email)</span>
            <input
              type="email"
              value={contact}
              maxLength={160}
              onChange={(event) => setContact(event.target.value)}
              placeholder="Solo se vuoi essere ricontattato"
              autoComplete="email"
            />
          </label>
          {error ? <p className="small" style={{ color: "var(--brick-dark)", marginTop: 8 }}>{error}</p> : null}
          <p className="tiny muted" style={{ marginTop: 8 }}>
            Non inserire dati personali non necessari. Le segnalazioni sono conservate per 180 giorni e non vengono pubblicate automaticamente.
          </p>
          <div className="actions">
            <button className="btn btn-primary" type="submit" disabled={state === "sending"}>
              {state === "sending" ? "Invio…" : "Invia segnalazione"}
            </button>
            <button className="btn" type="button" onClick={() => setOpen(false)} disabled={state === "sending"}>Annulla</button>
          </div>
        </form>
      )}
    </section>
  );
}
