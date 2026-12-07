import { vi } from "vitest";
import { mockFetch, resetMockState } from "../src/mock/server";
import { resetDemoUser } from "../src/mock/session";

export const CONTRACT_ID = "3f7a1c62-8d4b-4f2e-9a51-6c0d2b7e9f13";

export function setLocation(search: string, path = "/sales/contracts/" + CONTRACT_ID): void {
  window.history.replaceState({}, "", path + (search ? "?" + search : ""));
}

export function installMockFetch() {
  resetMockState();
  resetDemoUser();
  const spy = vi.fn(mockFetch);
  globalThis.fetch = spy as unknown as typeof fetch;
  return spy;
}

export function callsTo(spy: ReturnType<typeof installMockFetch>, method: string) {
  return spy.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === method);
}

