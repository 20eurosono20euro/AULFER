export type Route =
  | { name: "mappa" }
  | { name: "aperto" }
  | { name: "info" }
  | { name: "sede"; id: string }
  | { name: "admin" };

const listeners = new Set<() => void>();

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, "").replace(/\/$/, "");
  const [head, ...rest] = clean.split("/");
  switch (head) {
    case "aperto":
      return { name: "aperto" };
    case "info":
      return { name: "info" };
    case "admin":
      return { name: "admin" };
    case "sede":
      return rest[0] ? { name: "sede", id: rest[0] } : { name: "mappa" };
    default:
      return { name: "mappa" };
  }
}

export function currentRoute(): Route {
  return parseHash(typeof window === "undefined" ? "" : window.location.hash);
}

export function navigate(to: string): void {
  if (typeof window === "undefined") return;
  // Forma canonica con barra (#/mappa, #/sede/<id>): coerente con i link
  // condivisi, con le scorciatoie del manifest e con parseHash, che accetta
  // comunque anche la forma senza barra.
  const next = to.startsWith("#") ? to : "#/" + to;
  if (window.location.hash === next) {
    listeners.forEach((listener) => listener());
    return;
  }
  window.location.hash = next;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onHashChange = () => listener();
  window.addEventListener("hashchange", onHashChange);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("hashchange", onHashChange);
  };
}
