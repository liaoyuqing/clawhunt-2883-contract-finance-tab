import { render, screen, waitFor } from "@testing-library/react";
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

/**
 * 卡片在请求未回来时也会渲染「加载中」占位，因此不能以「元素存在」判定数据就绪。
 * 这里等到该卡片文本真正等于期望值再返回；超时由 waitFor 报出最后一次实际文本。
 */
async function expectSummary(testId: string, expected: string): Promise<void> {
  await waitFor(
    () => {
      expect(screen.getByTestId(testId).textContent).toBe(expected);
    },
    { timeout: 5000 },
  );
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

    await expectSummary("summary-total_fen", yuan(expected.total_fen));
    await expectSummary("summary-received_fen", yuan(expected.received_fen));
    await expectSummary("summary-outstanding_fen", yuan(expected.outstanding_fen));
    await expectSummary("summary-overdue_fen", yuan(expected.overdue_fen));
    await expectSummary("summary-max_overdue_days", String(expected.max_overdue_days) + " 天");
    await expectSummary("summary-invoiced_fen", yuan(expected.invoiced_fen));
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
    await expectSummary("summary-total_fen", "¥650,000.00");
    await expectSummary("summary-received_fen", "¥450,000.00");
    await expectSummary("summary-outstanding_fen", "¥200,000.00");
    await expectSummary("summary-overdue_fen", "¥0.00");
    await expectSummary("summary-max_overdue_days", "—");
    await expectSummary("summary-invoiced_fen", "¥250,000.00");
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
