import type { InvoiceStatus } from "../types";

export const INVOICE_TEXT: Record<InvoiceStatus, string> = {
  none: "未开票",
  pending: "开票中",
  partial: "部分开票",
  issued: "已开票",
  red_flushed: "已红冲",
  voided: "已作废",
};

export const INVOICE_STATUS_ORDER: InvoiceStatus[] = [
  "none",
  "pending",
  "partial",
  "issued",
  "red_flushed",
  "voided",
];
