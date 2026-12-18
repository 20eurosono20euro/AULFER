import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { ReportItem } from "../lib/api";
import { adminModerate, adminReports, adminSession, ApiError } from "../lib/api";
import { formatDateLong } from "../lib/format";
import { ChevronLeftIcon, LockIcon } from "../components/icons";

const TOKEN_KEY = "fsm.admin.token.v1";

function statusLabel(status: ReportItem["status"]): string {
  if (status === "accepted") return "Accettata";
  if (status === "rejected") return "Scartata";
  return "In attesa";
}

export function AdminPage({ onClose }: { onClose: () => void }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? "");
  const [draft, setDraft] = useState("");
  const [authed, setAuthed] = useState(false);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"pending" | "all">("pending");

  const load = async (activeToken: string) => {
    setBusy(true);
    setError(null);
    try {
      const data = await adminReports(activeToken);
      setReports(data.items);
      setAuthed(true);
    } catch (cause) {
      setAuthed(false);
      setError(cause instanceof ApiError ? cause.message : "Impossibile contattare il server");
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
    if (value.length < 16) {
      setError("Il token deve avere almeno 16 caratteri");
      return;
    }
    try {
      await adminSession(value);
      sessionStorage.setItem(TOKEN_KEY, value);
      setToken(value);
      setDraft("");
      await load(value);
    } catch (cause) {
      setAuthed(false);
      setError(cause instanceof ApiError ? cause.message : "Impossibile contattare il server");
    }
  };

  const moderate = async (item: ReportItem, status: "accepted" | "rejected") => {
    try {
      await adminModerate(token, item.id, status);
      setReports((current) => current.map((row) => (row.id === item.id ? { ...row, status } : row)));
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Operazione non riuscita");
    }
  };

  const logout = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken("");
    setAuthed(false);
    setReports([]);
  };

  const visible = filter === "pending" ? reports.filter((item) => item.status === "pending") : reports;

  return (
    <div className="detail">
      <div className="detail-scroll">
        <div className="detail-body" style={{ paddingTop: "calc(var(--safe-t) + 14px)" }}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div className="row">
              <button className="icon-btn" type="button" onClick={onClose} aria-label="Torna alla mappa">
                <ChevronLeftIcon size={20} />
              </button>
              <h1 className="detail-title">Moderazione</h1>
            </div>
            {authed ? (
              <button className="btn" type="button" onClick={logout}>Esci</button>
            ) : null}
          </div>

          {!authed ? (
            <section className="admin-login">
              <LockIcon size={26} />
              <h2 style={{ marginTop: 8 }}>Accesso riservato</h2>
              <p className="small muted" style={{ marginTop: 4 }}>
                Inserisci il token amministrativo configurato sul server. Il token resta nella scheda del browser e non viene salvato altrove.
              </p>
              <form onSubmit={login} style={{ marginTop: 12 }}>
                <label className="field">
                  <span className="lbl">Token amministrativo</span>
                  <input
                    type="password"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    autoComplete="current-password"
                    placeholder="••••••••••••••••"
                  />
                </label>
                <div className="actions">
                  <button className="btn btn-primary" type="submit" disabled={busy}>
                    {busy ? "Verifica…" : "Entra"}
                  </button>
                </div>
              </form>
            </section>
          ) : (
            <>
              <div className="row" style={{ marginTop: 14 }}>
                <button className="chip" type="button" aria-pressed={filter === "pending"} onClick={() => setFilter("pending")}>
                  In attesa ({reports.filter((item) => item.status === "pending").length})
                </button>
                <button className="chip" type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
                  Tutte ({reports.length})
                </button>
                <button className="chip" type="button" onClick={() => void load(token)}>Aggiorna</button>
              </div>

              {visible.length === 0 ? (
                <div className="empty">
                  <strong>Nessuna segnalazione</strong>
                  <span>Le nuove segnalazioni compariranno qui.</span>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th scope="col">Data</th>
                        <th scope="col">Sede</th>
                        <th scope="col">Messaggio</th>
                        <th scope="col">Contatto</th>
                        <th scope="col">Stato</th>
                        <th scope="col">Azioni</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((item) => (
                        <tr key={item.id}>
                          <td className="mono">{formatDateLong(item.createdAt.slice(0, 10))}</td>
                          <td>{item.venueName ?? "Generale"}</td>
                          <td style={{ maxWidth: 380, whiteSpace: "pre-wrap" }}>{item.message}</td>
                          <td className="small">{item.contact ?? "—"}</td>
                          <td>{statusLabel(item.status)}</td>
                          <td>
                            <div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
                              <button className="btn" type="button" onClick={() => void moderate(item, "accepted")} disabled={item.status === "accepted"}>
                                Accetta
                              </button>
                              <button className="btn" type="button" onClick={() => void moderate(item, "rejected")} disabled={item.status === "rejected"}>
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

          {error ? <p className="notice notice-warn" role="alert" style={{ marginTop: 12 }}>{error}</p> : null}
        </div>
      </div>
    </div>
  );
}
