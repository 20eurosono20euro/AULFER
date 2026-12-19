import { useEffect, useRef, useState } from "react";
import { ApiError, sendReport } from "../lib/api";
import { loadTurnstile, turnstileEnabled, TURNSTILE_SITE_KEY, type TurnstileApi } from "../lib/turnstile";
import { AlertIcon, CheckIcon } from "./icons";

/**
 * Modulo di segnalazione. Vive dentro il gruppo richiudibile "Segnala un problema"
 * della scheda sede: il titolo del gruppo fa da intestazione, quindi qui non
 * serve un h2. Il flusso resta quello di sempre: Apri il modulo -> textarea ->
 * Invia segnalazione -> Segnalazione registrata.
 */
export function ReportForm({ venueId, venueName }: { venueId: string | null; venueName: string | null }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  // Turnstile: il widget esiste solo se la site key e configurata a build time.
  const [token, setToken] = useState("");
  const [widgetReady, setWidgetReady] = useState(false);
  const [widgetError, setWidgetError] = useState<string | null>(null);
  const widgetRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const apiRef = useRef<TurnstileApi | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!open || !turnstileEnabled()) return;
    let cancelled = false;
    setWidgetError(null);
    loadTurnstile()
      .then((api) => {
        if (cancelled || !widgetRef.current || widgetIdRef.current !== null) return;
        apiRef.current = api;
        widgetIdRef.current = api.render(widgetRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "auto",
          language: "it",
          callback: (value) => { setToken(value); setWidgetReady(true); setWidgetError(null); },
          "expired-callback": () => { setToken(""); setWidgetReady(false); },
          "error-callback": () => {
            setToken("");
            setWidgetReady(false);
            setWidgetError("La verifica anti-spam non si e caricata. Riprova o ricarica la pagina.");
          },
        });
      })
      .catch(() => {
        if (!cancelled) setWidgetError("La verifica anti-spam non e disponibile. Controlla la connessione e riprova.");
      });
    return () => {
      cancelled = true;
      const api = apiRef.current;
      const id = widgetIdRef.current;
      if (api && id !== null) {
        try { api.remove(id); } catch { /* widget gia rimosso */ }
      }
      apiRef.current = null;
      widgetIdRef.current = null;
      setToken("");
      setWidgetReady(false);
    };
  }, [open]);

  // All apertura del modulo il focus va alla textarea: il pulsante che lo apre
  // sparisce e chi usa la tastiera non resta senza punto di partenza.
  useEffect(() => {
    if (open && state !== "done") textareaRef.current?.focus();
  }, [open, state]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (message.trim().length < 10) {
      setError("Scrivi almeno una frase (10 caratteri) per descrivere il problema.");
      return;
    }
    if (turnstileEnabled() && !token) {
      setError("Completa la verifica anti-spam prima di inviare.");
      return;
    }
    setState("sending");
    setError(null);
    sendReport({ venueId, message: message.trim(), contact: contact.trim() || null, turnstileToken: token || undefined })
      .then(() => {
        setState("done");
        setMessage("");
        setContact("");
        setToken("");
        setOpen(false);
      })
      .catch((err: unknown) => {
        setState("idle");
        setError(err instanceof ApiError ? err.message : "Invio non riuscito, riprova più tardi.");
      });
  };

  if (state === "done") {
    return (
      <div className="report">
        <div className="notice notice-ok" role="status">
          <CheckIcon size={16} />
          <div>
            <strong>Segnalazione registrata.</strong>
            <p>Grazie: verrà controllata prima di aggiornare gli orari o i servizi{venueName ? " di " + venueName : ""}.</p>
          </div>
        </div>
        <div className="actions">
          <button className="btn" type="button" onClick={() => { setState("idle"); setOpen(true); }}>Invia un&apos;altra segnalazione</button>
        </div>
      </div>
    );
  }

  if (!open) {
    return (
      <div className="report">
        <p className="report-intro">
          Orari cambiati, sala chiusa, servizio non più disponibile? Scrivilo qui: la segnalazione viene verificata sulla fonte ufficiale prima di
          modificare i dati.
        </p>
        <div className="actions">
          <button className="btn" type="button" onClick={() => setOpen(true)}>
            <AlertIcon size={17} />
            Apri il modulo
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="report-form" onSubmit={submit} noValidate>
      <label className="field">
        <span className="lbl">Cosa non è più corretto?</span>
        <textarea
          ref={textareaRef}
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
      {turnstileEnabled() ? (
        <div className="turnstile-box">
          <div ref={widgetRef} />
          {widgetError ? (
            <p className="tiny form-error" role="alert">{widgetError}</p>
          ) : !widgetReady ? (
            <p className="tiny muted">Verifica anti-spam in caricamento…</p>
          ) : null}
        </div>
      ) : null}
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <p className="report-privacy">
        Non inserire dati personali non necessari. Le segnalazioni sono conservate per 180 giorni e non vengono pubblicate automaticamente.
      </p>
      <div className="actions">
        <button className="btn btn-primary" type="submit" disabled={state === "sending"}>
          {state === "sending" ? "Invio…" : "Invia segnalazione"}
        </button>
        <button className="btn" type="button" onClick={() => setOpen(false)} disabled={state === "sending"}>Annulla</button>
      </div>
    </form>
  );
}
