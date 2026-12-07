import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import App from "../src/App";
import { planRows } from "../src/mock/finance";
import { buildWorkbook, exportFileName } from "../src/utils/xlsx";
import { installMockFetch, setLocation } from "./helpers";

function bodyRows(): HTMLElement[] {
  return Array.from(document.querySelectorAll("tbody.t-table__body tr")) as HTMLElement[];
}

async function pickPlan(label: string): Promise<void> {
  const select = document.querySelector(".finance-toolbar .t-select") as HTMLElement;
  expect(select).toBeTruthy();
  fireEvent.click(select);
  const option = await screen.findByText(label);
  fireEvent.click(option);
}

describe("AC2 切换到 v1 后表格显示旧版本分期", () => {
  it("默认 v2 首行 24 万，切到 v1 后首行 25 万且出现历史版本提示", async () => {
    setLocation("tab=finance");
    installMockFetch();
    render(<App />);

    await waitFor(() => expect(bodyRows().length).toBe(8));
    expect(bodyRows()[0].textContent).toContain("首付款");
    expect(bodyRows()[0].textContent).toContain("2025-01-15");
    expect(bodyRows()[0].textContent).toContain("¥240,000.00");
    expect(screen.getByTestId("summary-total_fen").textContent).toBe("¥788,000.00");
    expect(document.querySelector(".finance-version-banner")).toBeNull();

    await pickPlan("v1（历史）");

    await waitFor(() => expect(bodyRows().length).toBe(4));
    expect(bodyRows()[0].textContent).toContain("首付款");
    expect(bodyRows()[0].textContent).toContain("2024-03-15");
    expect(bodyRows()[0].textContent).toContain("¥250,000.00");
    expect(bodyRows()[0].textContent).not.toContain("¥240,000.00");
    expect(window.location.search).toContain("plan=v1");
    expect(screen.getByTestId("summary-total_fen").textContent).toBe("¥650,000.00");
    expect(screen.getByText(/正在查看历史版本 v1/).textContent).toContain("生效于 2024-03-01");
    expect(screen.getByText(/正在查看历史版本 v1/).textContent).toContain("已被 v2 替代");

    const locked = Array.from(document.querySelectorAll('[title="历史版本不可操作"]')) as HTMLElement[];
    expect(locked.length).toBe(4);
    locked.forEach((node) => {
      expect(node.className).toContain("t-is-disabled");
      expect(["发起开票", "已开票"]).toContain(node.textContent);
    });
  });

  it("带 plan=v1 直接打开时无需点击即为历史版本（刷新保持）", async () => {
    setLocation("tab=finance&plan=v1");
    installMockFetch();
    render(<App />);

    await waitFor(() => expect(bodyRows().length).toBe(4));
    expect(bodyRows()[0].textContent).toContain("¥250,000.00");
    expect(screen.getByText(/正在查看历史版本 v1/)).toBeTruthy();
  });

  it("非法版本号回落到当前版本", async () => {
    setLocation("tab=finance&plan=9");
    installMockFetch();
    render(<App />);

    await waitFor(() => expect(bodyRows().length).toBe(8));
    expect(screen.queryByText(/正在查看历史版本/)).toBeNull();
  });

  it("历史版本导出的 xlsx 第 2 行标注快照，金额为数值型", () => {
    const workbook = buildWorkbook({
      contractNo: "HT-2025-0031",
      version: 1,
      currentVersion: 2,
      effectiveFrom: "2024-03-01",
      rows: planRows(1),
    });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    expect(sheet["A2"].v).toBe("历史版本快照（生效于 2024-03-01，当前版本 v2）");
    expect(sheet["A4"].v).toBe("期次");
    expect(sheet["E5"].t).toBe("n");
    expect(sheet["E5"].v).toBe(250000);
    expect(exportFileName("HT-2025-0031", 1)).toBe("contract-HT-2025-0031-plan-v1.xlsx");
    const roundTrip = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { range: 3 });
    expect(roundTrip.length).toBe(4);
    expect(roundTrip[0]["应收(元)"]).toBe(250000);
  });
});

