import type { Contract, FinanceSummary, Installment, PaymentItem } from "../types";
import { rowIsOverdue, sortByDueDate } from "../utils/overdue";

export type ContractRecord = Omit<Contract, "my_role">;

export const CONTRACT: ContractRecord = {
  id: "3f7a1c62-8d4b-4f2e-9a51-6c0d2b7e9f13",
  no: "HT-2025-0031",
  title: "会员空间年度服务合同（虚构样例）",
  owner_id: "u-sales-01",
  current_plan_version: 2,
  plan_versions: [
    { version: 1, effective_from: "2024-03-01", note: "首版：押金加半年付" },
    { version: 2, effective_from: "2025-01-01", note: "调整版：季度付加增值服务" },
  ],
};

/** 历史版本 v1：金额与期次均与 v2 不同，用于验证切换后读的是该版本快照。 */
const PLAN_V1: Installment[] = [
  {
    id: "0b1c5e70-3a44-4c19-9d02-71e5c8a3b601",
    seq: 1,
    fee_type: "首付款",
    period_start: "2024-01-01",
    period_end: "2024-12-31",
    due_date: "2024-03-15",
    due_fen: 25_000_000,
    received_fen: 25_000_000,
    invoiced_fen: 25_000_000,
    status: "settled",
    invoice_status: "issued",
    is_overdue: false,
    overdue_days: 0,
  },
  {
    id: "0b1c5e70-3a44-4c19-9d02-71e5c8a3b602",
    seq: 2,
    fee_type: "服务费（上半年）",
    period_start: "2024-01-01",
    period_end: "2024-06-30",
    due_date: "2024-09-15",
    due_fen: 15_000_000,
    received_fen: 15_000_000,
    invoiced_fen: 0,
    status: "settled",
    invoice_status: "red_flushed",
    is_overdue: false,
    overdue_days: 0,
  },
  {
    id: "0b1c5e70-3a44-4c19-9d02-71e5c8a3b603",
    seq: 4,
    fee_type: "服务费（下半年）",
    period_start: "2024-07-01",
    period_end: "2024-12-31",
    due_date: "2025-03-15",
    due_fen: 15_000_000,
    received_fen: 5_000_000,
    invoiced_fen: 0,
    status: "partial",
    invoice_status: "pending",
    is_overdue: false,
    overdue_days: 0,
  },
  {
    id: "0b1c5e70-3a44-4c19-9d02-71e5c8a3b604",
    seq: 3,
    fee_type: "年度续约服务费",
    period_start: "2025-01-01",
    period_end: "2025-12-31",
    due_date: "2025-01-31",
    due_fen: 10_000_000,
    received_fen: 0,
    invoiced_fen: 0,
    status: "planned",
    invoice_status: "none",
    is_overdue: false,
    overdue_days: 0,
  },
];

/** 当前版本 v2：8 期覆盖 6 种状态，其中 2 期逾期。 */
const PLAN_V2: Installment[] = [
  { id: "5d2f8a10-6c31-4b7e-b2a9-3e14d6c8f701", seq: 1, fee_type: "首付款", period_start: "2025-01-01", period_end: "2025-12-31", due_date: "2025-01-15", due_fen: 24_000_000, received_fen: 24_000_000, invoiced_fen: 24_000_000, status: "settled", invoice_status: "issued", is_overdue: false, overdue_days: 0 },
  { id: "5d2f8a10-6c31-4b7e-b2a9-3e14d6c8f702", seq: 2, fee_type: "季度服务费（一季度）", period_start: "2025-01-01", period_end: "2025-03-31", due_date: "2025-04-15", due_fen: 12_000_000, received_fen: 12_000_000, invoiced_fen: 12_000_000, status: "settled", invoice_status: "issued", is_overdue: false, overdue_days: 0 },
  { id: "5d2f8a10-6c31-4b7e-b2a9-3e14d6c8f703", seq: 3, fee_type: "季度服务费（二季度）", period_start: "2025-04-01", period_end: "2025-06-30", due_date: "2025-07-15", due_fen: 12_000_000, received_fen: 6_000_000, invoiced_fen: 6_000_000, status: "partial", invoice_status: "partial", is_overdue: false, overdue_days: 0 },
  { id: "5d2f8a10-6c31-4b7e-b2a9-3e14d6c8f704", seq: 6, fee_type: "季度服务费（三季度）", period_start: "2025-07-01", period_end: "2025-09-30", due_date: "2025-10-15", due_fen: 12_000_000, received_fen: 0, invoiced_fen: 0, status: "overdue", invoice_status: "none", is_overdue: true, overdue_days: 53 },
  { id: "5d2f8a10-6c31-4b7e-b2a9-3e14d6c8f705", seq: 8, fee_type: "季度服务费（四季度）", period_start: "2025-10-01", period_end: "2025-12-31", due_date: "2026-01-15", due_fen: 12_000_000, received_fen: 0, invoiced_fen: 0, status: "planned", invoice_status: "none", is_overdue: false, overdue_days: 0 },
  { id: "5d2f8a10-6c31-4b7e-b2a9-3e14d6c8f706", seq: 7, fee_type: "增值服务费（活动场地）", period_start: "2025-11-01", period_end: "2025-11-30", due_date: "2025-11-30", due_fen: 4_800_000, received_fen: 0, invoiced_fen: 0, status: "overdue", invoice_status: "none", is_overdue: true, overdue_days: 7 },
  { id: "5d2f8a10-6c31-4b7e-b2a9-3e14d6c8f707", seq: 5, fee_type: "会员活动补贴（减免）", period_start: "2025-09-01", period_end: "2025-09-30", due_date: "2025-09-30", due_fen: 2_000_000, received_fen: 0, invoiced_fen: 0, status: "waived", invoice_status: "none", is_overdue: false, overdue_days: 0 },
  { id: "5d2f8a10-6c31-4b7e-b2a9-3e14d6c8f708", seq: 4, fee_type: "临时加价项（作废）", period_start: "2025-08-01", period_end: "2025-08-31", due_date: "2025-08-31", due_fen: 3_000_000, received_fen: 0, invoiced_fen: 0, status: "void", invoice_status: "voided", is_overdue: false, overdue_days: 0 },
];

export const PLAN_INSTALLMENTS: Record<number, Installment[]> = { 1: PLAN_V1, 2: PLAN_V2 };

/**
 * 汇总口径（与后端 finance 接口一致，前端不重复推导）：
 * 1. 作废行不参与任何统计；2. 减免行计入合同总额与已开票，但不计入未收；
 * 3. 未收 = 应收 - 已收（不小于 0）；4. 逾期金额 = 逾期行的未收；最长逾期天数取逾期行最大值。
 */
export function summarize(rows: Installment[]): FinanceSummary {
  let total = 0;
  let received = 0;
  let outstanding = 0;
  let overdue = 0;
  let invoiced = 0;
  let maxDays = 0;
  for (const row of rows) {
    if (row.status === "void") continue;
    total += row.due_fen;
    received += row.received_fen;
    invoiced += row.invoiced_fen;
    if (row.status === "waived") continue;
    const open = Math.max(row.due_fen - row.received_fen, 0);
    outstanding += open;
    if (rowIsOverdue(row)) {
      overdue += open;
      maxDays = Math.max(maxDays, row.overdue_days);
    }
  }
  return {
    total_fen: total,
    received_fen: received,
    outstanding_fen: outstanding,
    overdue_fen: overdue,
    max_overdue_days: maxDays,
    invoiced_fen: invoiced,
  };
}

export function planRows(version: number): Installment[] {
  const rows = PLAN_INSTALLMENTS[version];
  if (!rows) throw new Error(`PLAN_NOT_FOUND: v${version}`);
  return sortByDueDate(rows);
}

export const PAYMENTS: Record<string, PaymentItem[]> = {
  "5d2f8a10-6c31-4b7e-b2a9-3e14d6c8f701": [
    { id: "pay-0001", paid_at: "2025-01-12T03:20:00Z", amount_fen: 14_000_000, channel: "对公转账", remark: "首付款第一期" },
    { id: "pay-0002", paid_at: "2025-01-20T08:05:00Z", amount_fen: 10_000_000, channel: "对公转账", remark: "首付款尾款" },
  ],
  "5d2f8a10-6c31-4b7e-b2a9-3e14d6c8f703": [
    { id: "pay-0003", paid_at: "2025-07-28T06:41:00Z", amount_fen: 6_000_000, channel: "银行承兑", remark: "二季度服务费部分到账" },
  ],
};
