import * as XLSX from "xlsx";
import type { Installment } from "../types";
import { STATUS_META } from "../components/finance/StatusTag";
import { INVOICE_TEXT } from "./invoiceStatus";
import { fenToYuanNumber } from "./money";

export const EXPORT_COLUMNS = [
  "期次",
  "费用类型",
  "周期",
  "到期日",
  "应收(元)",
  "已收(元)",
  "状态",
  "开票状态",
] as const;

export const MAX_EXPORT_ROWS = 2000;

export interface ExportInput {
  contractNo: string;
  version: number;
  currentVersion: number;
  effectiveFrom: string;
  rows: Installment[];
}

export function buildExportRows(rows: Installment[]): Array<Array<string | number>> {
  return rows.map((row) => [
    row.seq,
    row.fee_type,
    row.period_start + " ~ " + row.period_end,
    row.due_date,
    fenToYuanNumber(row.due_fen),
    fenToYuanNumber(row.received_fen),
    STATUS_META[row.status].text,
    INVOICE_TEXT[row.invoice_status],
  ]);
}

export function exportFileName(contractNo: string, version: number): string {
  return "contract-" + contractNo + "-plan-v" + version + ".xlsx";
}

/** 第 1 行标题、第 2 行版本说明、第 3 行留空、第 4 行表头，金额为数值型单元格。 */
export function buildWorkbook(input: ExportInput): XLSX.WorkBook {
  const { contractNo, version, currentVersion, effectiveFrom, rows } = input;
  if (rows.length > MAX_EXPORT_ROWS) {
    throw new Error("导出行数超过 " + MAX_EXPORT_ROWS + " 行，请按计划版本分批导出");
  }
  const title = "合同 " + contractNo + " · 回款计划 v" + version;
  const subtitle =
    version === currentVersion
      ? "当前版本"
      : "历史版本快照（生效于 " + effectiveFrom + "，当前版本 v" + currentVersion + "）";
  const sheet = XLSX.utils.aoa_to_sheet([
    [title],
    [subtitle],
    [],
    [...EXPORT_COLUMNS],
    ...buildExportRows(rows),
  ]);
  sheet["!cols"] = [
    { wch: 6 },
    { wch: 26 },
    { wch: 24 },
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 12 },
    { wch: 12 },
  ];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "v" + version);
  return workbook;
}

export function exportInstallmentsXlsx(input: ExportInput): string {
  const workbook = buildWorkbook(input);
  const fileName = exportFileName(input.contractNo, input.version);
  XLSX.writeFile(workbook, fileName);
  return fileName;
}
