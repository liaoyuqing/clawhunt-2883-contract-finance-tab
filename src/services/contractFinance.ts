import type { Contract, FinancePayload, PaymentItem } from "../types";
import { getDemoUser } from "../mock/session";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      // 演示工程用请求头模拟登录态；接真实网关后由会话中间件注入，这里删掉即可。
      "X-Demo-User": getDemoUser().id,
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    throw new ApiError(
      response.status,
      typeof body.code === "string" ? body.code : "UNKNOWN",
      typeof body.message === "string" ? body.message : `请求失败（HTTP ${response.status}）`,
    );
  }
  return body as T;
}

export function getContract(contractId: string): Promise<Contract> {
  return request<Contract>(`/api/sales/contracts/${contractId}`);
}

export function getFinance(contractId: string, planVersion: number): Promise<FinancePayload> {
  return request<FinancePayload>(`/api/sales/contracts/${contractId}/finance?plan=v${planVersion}`);
}

export function createInvoice(
  contractId: string,
  installmentIds: string[],
  idempotencyKey: string,
): Promise<{ invoice_id: string }> {
  return request<{ invoice_id: string }>(`/api/sales/contracts/${contractId}/invoices`, {
    method: "POST",
    body: JSON.stringify({ installment_ids: installmentIds, idempotency_key: idempotencyKey }),
  });
}

export function getPayments(installmentId: string): Promise<{ items: PaymentItem[] }> {
  return request<{ items: PaymentItem[] }>(
    `/api/finance/payments?installment_id=${encodeURIComponent(installmentId)}`,
  );
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return `${error.message}（${error.code}）`;
  if (error instanceof Error) return error.message;
  return "未知错误";
}

