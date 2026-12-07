export type Role = "sales_rep" | "member_manager" | "finance" | "admin";

export type InstallmentStatus =
  | "planned"
  | "partial"
  | "settled"
  | "overdue"
  | "waived"
  | "void";

/** 开票状态：申请中、部分开票、已开票、已红冲、已作废都要能在表格里区分。 */
export type InvoiceStatus = "none" | "pending" | "partial" | "issued" | "red_flushed" | "voided";

export interface PlanVersion {
  version: number;
  effective_from: string;
  note: string;
}

export interface Contract {
  id: string;
  no: string;
  title: string;
  owner_id: string;
  my_role: Role;
  plan_versions: PlanVersion[];
  current_plan_version: number;
}

export interface Installment {
  id: string;
  seq: number;
  fee_type: string;
  period_start: string;
  period_end: string;
  due_date: string;
  due_fen: number;
  received_fen: number;
  invoiced_fen: number;
  status: InstallmentStatus;
  invoice_status: InvoiceStatus;
  is_overdue: boolean;
  overdue_days: number;
}

export interface FinanceSummary {
  total_fen: number;
  received_fen: number;
  outstanding_fen: number;
  overdue_fen: number;
  max_overdue_days: number;
  invoiced_fen: number;
}

export interface FinancePayload {
  summary: FinanceSummary;
  installments: Installment[];
}

export interface PaymentItem {
  id: string;
  paid_at: string;
  amount_fen: number;
  channel: string;
  remark: string;
}
