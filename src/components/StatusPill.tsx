import type { Status } from "../lib/hours";

const LABELS: Record<Status["kind"], string> = {
  open: "Aperto",
  "closing-soon": "Chiude presto",
  closed: "Chiuso",
  unknown: "Da verificare",
  expired: "Orario scaduto",
};

export function StatusPill({ status, short = false, title }: { status: Status; short?: boolean; title?: string }) {
  const className = "pill pill-" + (status.kind === "closing-soon" ? "soon" : status.kind);
  return (
    <span className={className} title={title}>
      <span className="dot" aria-hidden="true" />
      <span>{short ? LABELS[status.kind] : status.label}</span>
    </span>
  );
}
