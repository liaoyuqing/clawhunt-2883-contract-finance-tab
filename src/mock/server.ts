import type { Contract, FinancePayload, Installment, Role } from "../types";
import { CONTRACT, PAYMENTS, planRows, summarize } from "./finance";
import { DEMO_USERS } from "./session";

const BASE_URL = "http://mock.local";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function headerValue(headers: HeadersInit | undefined, name: string): string | null {
  if (!headers) return null;
  if (headers instanceof Headers) return headers.get(name);
  const entries = Array.isArray(headers) ? headers : Object.entries(headers);
  const hit = entries.find(([key]) => key.toLowerCase() === name);
  return hit ? String(hit[1]) : null;
}

const issuedInstallments = new Set<string>();

export function resetMockState(): void {
  issuedInstallments.clear();
}

function roleOf(userId: string | null): Role | null {
  const user = DEMO_USERS.find((candidate) => candidate.id === userId);
  return user ? user.role : null;
}

function isFinance(role: Role | null): boolean {
  return role === "finance" || role === "admin";
}

function withInvoiceOverride(rows: Installment[]): Installment[] {
  return rows.map((row) =>
    issuedInstallments.has(row.id)
      ? { ...row, invoice_status: "issued" as const, invoiced_fen: row.due_fen }
      : row,
  );
}

/**
 * 接口桩：拦截 /api 前缀，行为与 README 的接口契约一致。
 * 接真实后端时删除 main.tsx 里的安装代码即可，页面与 services 不需要改。
 */
export async function mockFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const url = new URL(String(input), BASE_URL);
  const method = (init.method ?? "GET").toUpperCase();
  const userId = headerValue(init.headers, "x-demo-user");
  const role = roleOf(userId);
  const contractId = CONTRACT.id;

  if (method === "GET" && url.pathname === `/api/sales/contracts/${contractId}`) {
    if (!role) return json({ code: "UNAUTHENTICATED" }, 401);
    const body: Contract = { ...CONTRACT, my_role: role };
    return json(body);
  }

  if (method === "GET" && url.pathname === `/api/sales/contracts/${contractId}/finance`) {
    if (!role) return json({ code: "UNAUTHENTICATED" }, 401);
    if (!isFinance(role) && CONTRACT.owner_id !== userId) {
      return json({ code: "FORBIDDEN_NOT_OWNER", message: "该合同不在你的负责范围" }, 403);
    }
    const version = Number.parseInt((url.searchParams.get("plan") ?? "v2").replace(/^v/i, ""), 10);
    const rows = withInvoiceOverride(planRows(version));
    const payload: FinancePayload = { summary: summarize(rows), installments: rows };
    return json(payload);
  }

  if (method === "POST" && url.pathname === `/api/sales/contracts/${contractId}/invoices`) {
    if (!isFinance(role)) return json({ code: "FORBIDDEN_ROLE", message: "当前角色不可发起开票" }, 403);
    const body = JSON.parse(String(init.body ?? "{}")) as {
      installment_ids?: string[];
      idempotency_key?: string;
    };
    const ids = body.installment_ids ?? [];
    if (ids.length === 0 || !body.idempotency_key) {
      return json({ code: "INVALID_ARGUMENT" }, 400);
    }
    if (ids.some((id) => issuedInstallments.has(id))) {
      return json({ code: "INVOICE_EXISTS", message: "该期已开票" }, 409);
    }
    ids.forEach((id) => issuedInstallments.add(id));
    return json({ invoice_id: `inv-${ids[0].slice(0, 8)}` });
  }

  if (method === "GET" && url.pathname === "/api/finance/payments") {
    const installmentId = url.searchParams.get("installment_id") ?? "";
    return json({ items: PAYMENTS[installmentId] ?? [] });
  }

  return json({ code: "NOT_FOUND", message: `未匹配的接口：${url.pathname}` }, 404);
}

