import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../src/App";
import { SummaryCards } from "../src/components/finance/SummaryCards";
import { PLAN_INSTALLMENTS } from "../src/mock/finance";
import type { FinanceSummary, Installment } from "../src/types";
import { installMockFetch, setLocation } from "./helpers";

const cny = new Intl.NumberFormat("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function yuan(fen: number): string {
  return "¥" + cny.format(fen / 100);
}

/** 测试侧独立实现接口口径，故意不复用页面的 summarize，避免同源错误互相印证。 */
function expectedFromRows(rows: Installment[]) {
  const active = rows.filter((row) => row.status !== "void");
  const payable = active.filter((row) => row.status !== "waived");
  const overdueRows = payable.filter((row) => row.status === "overdue" || row.is_overdue);
  const open = (row: Installment) => Math.max(row.due_fen - row.received_fen, 0);
  return {
    total_fen: active.reduce((sum, row) => sum + row.due_fen, 0),
    received_fen: active.reduce((sum, row) => sum + row.received_fen, 0),
    outstanding_fen: payable.reduce((sum, row) => sum + open(row), 0),
    overdue_fen: overdueRows.reduce((sum, row) => sum + open(row), 0),
    max_overdue_days: overdueRows.reduce((max, row) => Math.max(max, row.overdue_days), 0),
    invoiced_fen: active.reduce((sum, row) => sum + row.invoiced_fen, 0),
  };
}

async function waitForSummary(testId: string): Promise<string> {
  const node = await screen.findByTestId(testId);
  return node.textContent ?? "";
}

describe("AC1 汇总卡六项与 mock 数据的计算结果一致", () => {
  it("当前版本六项数值等于分期行按口径归并的结果", async () => {
    setLocation("tab=finance");
    installMockFetch();
    render(<App />);

    const expected = expectedFromRows(PLAN_INSTALLMENTS[2]);
    expect(expected).toEqual({
      total_fen: 78_800_000,
      received_fen: 42_000_000,
      outstanding_fen: 34_800_000,
      overdue_fen: 16_800_000,
      max_overdue_days: 53,
      invoiced_fen: 42_000_000,
    });

    expect(await waitForSummary("summary-total_fen")).toBe(yuan(expected.total_fen));
    expect(await waitForSummary("summary-received_fen")).toBe(yuan(expected.received_fen));
    expect(await waitForSummary("summary-outstanding_fen")).toBe(yuan(expected.outstanding_fen));
    expect(await waitForSummary("summary-overdue_fen")).toBe(yuan(expected.overdue_fen));
    expect(await waitForSummary("summary-max_overdue_days")).toBe(String(expected.max_overdue_days) + " 天");
    expect(await waitForSummary("summary-invoiced_fen")).toBe(yuan(expected.invoiced_fen));
    expect(yuan(78_800_000)).toBe("¥788,000.00");
  });

  it("v1 版本六项数值固定，无逾期时金额为 0、天数为破折号", async () => {
    setLocation("tab=finance&plan=v1");
    installMockFetch();
    render(<App />);

    const expected = expectedFromRows(PLAN_INSTALLMENTS[1]);
    expect(expected).toEqual({
      total_fen: 65_000_000,
      received_fen: 45_000_000,
      outstanding_fen: 20_000_000,
      overdue_fen: 0,
      max_overdue_days: 0,
      invoiced_fen: 25_000_000,
    });
    expect(await waitForSummary("summary-total_fen")).toBe("¥650,000.00");
    expect(await waitForSummary("summary-received_fen")).toBe("¥450,000.00");
    expect(await waitForSummary("summary-outstanding_fen")).toBe("¥200,000.00");
    expect(await waitForSummary("summary-overdue_fen")).toBe("¥0.00");
    expect(await waitForSummary("summary-max_overdue_days")).toBe("—");
    expect(await waitForSummary("summary-invoiced_fen")).toBe("¥250,000.00");
  });

  it("已开票为 0 时显示 ¥0.00 而不是空白", () => {
    const zero: FinanceSummary = {
      total_fen: 0,
      received_fen: 0,
      outstanding_fen: 0,
      overdue_fen: 0,
      max_overdue_days: 0,
      invoiced_fen: 0,
    };
    render(<SummaryCards summary={zero} loading={false} error={null} onRetry={() => {}} />);
    expect(screen.getByTestId("summary-invoiced_fen").textContent).toBe("¥0.00");
    expect(screen.getByTestId("summary-max_overdue_days").textContent).toBe("—");
    expect(screen.getByTestId("summary-overdue_fen").textContent).toBe("¥0.00");
  });
});
