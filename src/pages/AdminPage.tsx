import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { ReportItem } from "../lib/api";
import { adminModerate, adminReports, adminSession, ApiError } from "../lib/api";
import { formatDateLong } from "../lib/format";
import { AlertIcon, CheckIcon, ChevronLeftIcon, CloseIcon, LockIcon } from "../components/icons";
import "../styles-admin.css";

const TOKEN_KEY = "fsm.admin.token.v1";
/** Il server accetta token di almeno 24 caratteri: il client lo verifica prima. */
const MIN_TOKEN_LENGTH = 24;

type ModerationStatus = "accepted" | "rejected";

function statusLabel(status: ReportItem["status"]): string {
  if (status === "accepted") return "Accettata";
  if (status === "rejected") return "Scartata";
  return "In attesa";
}

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

export function AdminPage({ onClose }: { onClose: () => void }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? "");
  const [draft, setDraft] = useState("");
  const [authed, setAuthed] = useState(false);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Con un token gia in scheda parte subito la verifica della sessione.
  const [busy, setBusy] = useState(() => Boolean(sessionStorage.getItem(TOKEN_KEY)));
  const [actingId, setActingId] = useState<number | null>(null);
  const [filter, setFilter] = useState<"pending" | "all">("pending");

  const load = async (activeToken: string, keepSession = false) => {
    setBusy(true);
    setError(null);
    try {
      const data = await adminReports(activeToken);
      setReports(data.items);
      setAuthed(true);
    } catch (cause) {
      const expired = cause instanceof ApiError && cause.status === 401;
      // Un aggiornamento fallito per rete o server non butta fuori chi e gia dentro;
      // una sessione scaduta invece riporta alla schermata di accesso.
      if (!keepSession || expired) {
        setAuthed(false);
        setReports([]);
        if (expired) {
          sessionStorage.removeItem(TOKEN_KEY);
          setToken("");
        }
      }
      setError(errorMessage(cause, "Impossibile contattare il server"));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    void load(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (event: FormEvent) => {
    event.preventDefault();
    const value = draft.trim();
    if (value.length < MIN_TOKEN_LENGTH) {
      setError("Il token deve avere almeno 24 caratteri");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await adminSession(value);
      sessionStorage.setItem(TOKEN_KEY, value);
      setToken(value);
      setDraft("");
      await load(value);
    } catch (cause) {
      setAuthed(false);
      setError(errorMessage(cause, "Impossibile contattare il server"));
    } finally {
      setBusy(false);
    }
  };

  const moderate = async (item: ReportItem, status: ModerationStatus) => {
    setError(null);
    setActingId(item.id);
    try {
      await adminModerate(token, item.id, status);
      setReports((current) => current.map((row) => (row.id === item.id ? { ...row, status } : row)));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        sessionStorage.removeItem(TOKEN_KEY);
        setToken("");
        setAuthed(false);
        setReports([]);
      }
      setError(errorMessage(cause, "Operazione non riuscita"));
    } finally {
      setActingId(null);
    }
  };

  const logout = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken("");
    setDraft("");
    setAuthed(false);
    setReports([]);
    setError(null);
    setFilter("pending");
  };

  const pendingCount = reports.filter((item) => item.status === "pending").length;
  const visible = filter === "pending" ? reports.filter((item) => item.status === "pending") : reports;
  const emptyHint =
    filter === "pending" && reports.length > 0
      ? "Le segnalazioni già moderate sono in «Tutte»."
      : "Le nuove segnalazioni compariranno qui.";

  return (
    <div className="detail admin-page">
      <header className="admin-head">
        <div className="admin-head-inner">
          <div className="admin-head-main">
            <button className="icon-btn" type="button" onClick={onClose} aria-label="Torna alla mappa">
              <ChevronLeftIcon size={20} />
            </button>
            <h1 className="detail-title">Moderazione</h1>
          </div>
          {authed ? (
            <button className="btn admin-logout" type="button" onClick={logout}>
              Esci
            </button>
          ) : null}
        </div>
      </header>

      <div className="detail-scroll">
        <div className="detail-body">
          {!authed ? (
            <section className="admin-login" aria-labelledby="admin-login-title">
              <div className="admin-login-head">
                <span className="admin-login-icon">
                  <LockIcon size={20} />
                </span>
                <h2 id="admin-login-title">Accesso riservato</h2>
              </div>
              <p className="admin-login-intro">
                Inserisci il token configurato sul server. Resta solo in questa scheda del browser.
              </p>
              <form onSubmit={login}>
                <label className="field">
                  <span className="lbl">Token amministrativo</span>
                  <input
                    type="password"
                    value={draft}
                    onChange={(event) => {
                      setDraft(event.target.value);
                      if (error) setError(null);
                    }}
                    autoComplete="current-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="Incolla qui il token"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? "admin-login-error" : undefined}
                  />
                </label>
                {error ? (
                  <p className="notice notice-warn admin-alert" id="admin-login-error" role="alert">
                    <AlertIcon size={16} />
                    <span>{error}</span>
                  </p>
                ) : null}
                <div className="actions admin-login-actions">
                  <button className="btn btn-primary admin-login-submit" type="submit" disabled={busy}>
                    {busy ? "Verifica…" : "Entra"}
                  </button>
                </div>
              </form>
            </section>
          ) : (
            <>
              <div className="admin-toolbar">
                <div className="admin-filters" role="group" aria-label="Filtra segnalazioni">
                  <button
                    className="chip"
                    type="button"
                    aria-pressed={filter === "pending"}
                    onClick={() => setFilter("pending")}
                  >
                    In attesa ({pendingCount})
                  </button>
                  <button
                    className="chip"
                    type="button"
                    aria-pressed={filter === "all"}
                    onClick={() => setFilter("all")}
                  >
                    Tutte ({reports.length})
                  </button>
                </div>
                <button
                  className="btn admin-refresh"
                  type="button"
                  onClick={() => void load(token, true)}
                  disabled={busy}
                >
                  {busy ? "Aggiorno…" : "Aggiorna"}
                </button>
              </div>

              {error ? (
                <p className="notice notice-warn admin-alert" role="alert">
                  <AlertIcon size={16} />
                  <span>{error}</span>
                </p>
              ) : null}

              {visible.length === 0 ? (
                <div className="empty admin-empty">
                  <strong>Nessuna segnalazione</strong>
                  <span>{emptyHint}</span>
                </div>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table" role="table" aria-label="Segnalazioni">
                    <thead role="rowgroup">
                      <tr role="row">
                        <th scope="col" role="columnheader">Segnalazione</th>
                        <th scope="col" role="columnheader">Stato</th>
                        <th scope="col" role="columnheader">Azioni</th>
                      </tr>
                    </thead>
                    <tbody role="rowgroup">
                      {visible.map((item) => (
                        <tr key={item.id} role="row">
                          <td role="cell" className="admin-cell-main">
                            <div className="admin-report">
                              <div className="admin-report-head">
                                <span className="admin-venue">{item.venueName ?? "Generale"}</span>
                                <span className="admin-date mono">
                                  {formatDateLong(item.createdAt.slice(0, 10))}
                                </span>
                              </div>
                              <p className="admin-message">{item.message}</p>
                              {item.contact ? (
                                <p className="admin-contact">
                                  <span className="admin-contact-label">Contatto:</span>{" "}
                                  <span className="admin-contact-value">{item.contact}</span>
                                </p>
                              ) : null}
                            </div>
                          </td>
                          <td role="cell" className="admin-cell-status">
                            <span className="admin-status" data-status={item.status}>
                              <span className="admin-dot" aria-hidden="true" />
                              {statusLabel(item.status)}
                            </span>
                          </td>
                          <td role="cell" className="admin-cell-actions">
                            <div className="admin-row-actions">
                              <button
                                className="btn admin-accept"
                                type="button"
                                onClick={() => void moderate(item, "accepted")}
                                disabled={actingId === item.id || item.status === "accepted"}
                              >
                                <CheckIcon size={16} />
                                Accetta
                              </button>
                              <button
                                className="btn admin-reject"
                                type="button"
                                onClick={() => void moderate(item, "rejected")}
                                disabled={actingId === item.id || item.status === "rejected"}
                              >
                                <CloseIcon size={16} />
                                Scarta
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
