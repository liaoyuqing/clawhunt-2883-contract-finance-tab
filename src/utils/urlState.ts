export interface RouteState {
  contractId: string;
  tab: string;
  plan: number | null;
}

const CONTRACT_PATH = /^\/sales\/contracts\/([^/]+)\/?$/;

export function parseRoute(location: Location): RouteState {
  const matched = CONTRACT_PATH.exec(location.pathname);
  const query = new URLSearchParams(location.search);
  const planRaw = query.get("plan");
  const plan = planRaw ? Number.parseInt(planRaw.replace(/^v/i, ""), 10) : NaN;
  return {
    contractId: matched ? decodeURIComponent(matched[1]) : "",
    tab: query.get("tab") ?? "overview",
    plan: Number.isFinite(plan) ? plan : null,
  };
}

export function updateQuery(patch: Record<string, string | null>): void {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  window.history.replaceState({}, "", `${url.pathname}${url.search}`);
}

