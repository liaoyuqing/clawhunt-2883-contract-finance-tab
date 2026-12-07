import { render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../src/App";
import { INVOICE_STATUS_ORDER, INVOICE_TEXT } from "../src/utils/invoiceStatus";
import { installMockFetch, setLocation } from "./helpers";

function bodyRows(): HTMLElement[] {
  return Array.from(document.querySelectorAll("tbody.t-table__body tr")) as HTMLElement[];
}

function invoiceCells() {
  return bodyRows().map((row) => within(row).getByTestId("invoice-status"));
}

describe("AC1 分期表开票状态列", () => {
  it("6 种取值都有中文文案", () => {
    expect(INVOICE_STATUS_ORDER).toHaveLength(6);
    expect(INVOICE_STATUS_ORDER.map((status) => INVOICE_TEXT[status])).toEqual([
      "未开票",
      "开票中",
      "部分开票",
      "已开票",
      "已红冲",
      "已作废",
    ]);
  });

  it("v2 每一行都渲染开票状态，含部分开票与已作废", async () => {
    setLocation("tab=finance");
    installMockFetch();
    render(<App />);

    await waitFor(() => expect(bodyRows()).toHaveLength(8));
    expect(screen.getByText("开票状态")).toBeTruthy();
    expect(invoiceCells().map((cell) => cell.textContent)).toEqual([
      "已开票",
      "已开票",
      "部分开票",
      "已作废",
      "未开票",
      "未开票",
      "未开票",
      "未开票",
    ]);
    expect(invoiceCells().map((cell) => cell.getAttribute("data-invoice-status"))).toEqual([
      "issued",
      "issued",
      "partial",
      "voided",
      "none",
      "none",
      "none",
      "none",
    ]);
  });

  it("v1 历史版本显示已红冲与开票中", async () => {
    setLocation("tab=finance&plan=v1");
    installMockFetch();
    render(<App />);

    await waitFor(() => expect(bodyRows()).toHaveLength(4));
    expect(invoiceCells().map((cell) => cell.textContent)).toEqual([
      "已开票",
      "已红冲",
      "未开票",
      "开票中",
    ]);
  });
});
