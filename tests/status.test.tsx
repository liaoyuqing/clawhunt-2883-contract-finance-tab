import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../src/App";
import { STATUS_META } from "../src/components/finance/StatusTag";
import type { InstallmentStatus } from "../src/types";
import { installMockFetch, setLocation } from "./helpers";

const hexToRgb = (hex: string): string => {
  const value = parseInt(hex.slice(1), 16);
  return "rgb(" + ((value >> 16) & 255) + ", " + ((value >> 8) & 255) + ", " + (value & 255) + ")";
};

function bodyRows(): HTMLElement[] {
  return Array.from(document.querySelectorAll("tbody.t-table__body tr")) as HTMLElement[];
}

describe("AC3 逾期行高亮与六种状态颜色互不相同", () => {
  it("同一屏渲染 6 种状态，背景色两两不同且等于约定色值", async () => {
    setLocation("tab=finance");
    installMockFetch();
    render(<App />);

    await waitFor(() => expect(bodyRows().length).toBe(8));

    const tags = Array.from(document.querySelectorAll("[data-testid=\"status-tag\"]")) as HTMLElement[];
    expect(tags.length).toBe(8);

    const statuses = tags.map((tag) => tag.getAttribute("data-status") as InstallmentStatus);
    expect(new Set(statuses).size).toBe(6);
    expect(new Set(tags.map((tag) => getComputedStyle(tag).backgroundColor)).size).toBe(6);

    tags.forEach((tag) => {
      const status = tag.getAttribute("data-status") as InstallmentStatus;
      expect(tag.textContent).toBe(STATUS_META[status].text);
      expect(getComputedStyle(tag).backgroundColor).toBe(hexToRgb(STATUS_META[status].background));
      expect(getComputedStyle(tag).color).toBe("rgb(255, 255, 255)");
    });

    const texts = Array.from(new Set(tags.map((tag) => tag.textContent))).sort();
    expect(texts).toEqual(["作废", "减免", "已收齐", "待收", "逾期", "部分已收"].sort());
  });

  it("逾期行带 finance-row--overdue 且到期日下方显示逾期天数", async () => {
    setLocation("tab=finance");
    installMockFetch();
    render(<App />);

    await waitFor(() => expect(bodyRows().length).toBe(8));

    const overdueRows = bodyRows().filter((row) => row.className.includes("finance-row--overdue"));
    expect(overdueRows.length).toBe(2);
    expect(bodyRows().filter((row) => !row.className.includes("finance-row--overdue")).length).toBe(6);

    const overdueText = overdueRows.map((row) => row.textContent ?? "").join(" | ");
    expect(overdueText).toContain("已逾期 53 天");
    expect(overdueText).toContain("已逾期 7 天");
    expect(overdueText).toContain("¥120,000.00");
    expect(overdueText).toContain("¥48,000.00");

    const overdueTags = overdueRows.flatMap((row) =>
      Array.from(row.querySelectorAll("[data-testid=\"status-tag\"]")).map((tag) => tag.textContent),
    );
    expect(overdueTags).toEqual(["逾期", "逾期"]);
    expect(screen.getAllByText("已逾期 53 天").length).toBe(1);
    expect(screen.getAllByText("已逾期 7 天").length).toBe(1);
  });
});

