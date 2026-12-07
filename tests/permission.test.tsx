import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../src/App";
import { invoiceIdempotencyKey } from "../src/components/finance/InvoiceActions";
import { PLAN_INSTALLMENTS } from "../src/mock/finance";
import { setDemoUserKey } from "../src/mock/session";
import { installMockFetch, setLocation } from "./helpers";

function bodyRows(): HTMLElement[] {
  return Array.from(document.querySelectorAll("tbody.t-table__body tr")) as HTMLElement[];
}

describe("AC4 权限：非负责人无权限页，负责人只读，财务可操作", () => {
  it("非负责人（会员经理）只拿到无权限页，且不请求分期接口", async () => {
    setLocation("tab=finance&mock_user=sales-other");
    const spy = installMockFetch();
    render(<App />);

    await screen.findByTestId("no-permission");
    expect(screen.getByText("无权查看该合同")).toBeTruthy();
    expect(screen.getByText("403")).toBeTruthy();
    expect(screen.queryByTestId("summary-cards")).toBeNull();
    expect(screen.queryByText("回款与开票")).toBeNull();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(String(spy.mock.calls[0][0])).toBe("/api/sales/contracts/3f7a1c62-8d4b-4f2e-9a51-6c0d2b7e9f13");
    const urls = spy.mock.calls.map(([input]) => String(input));
    expect(urls.filter((url) => url.includes("/finance") || url.includes("/invoices"))).toEqual([]);
  });

  it("负责人（招商顾问）只读：看不到操作列，导出仍可用", async () => {
    setLocation("tab=finance&mock_user=sales-owner");
    installMockFetch();
    render(<App />);

    await waitFor(() => expect(bodyRows().length).toBe(8));
    expect(screen.queryByText("发起开票")).toBeNull();
    expect(screen.queryByText("到账明细")).toBeNull();
    expect(screen.queryByText("开票状态")).toBeTruthy();
    expect(screen.getByText("导出 xlsx")).toBeTruthy();
  });

  it("财务可操作：发起开票只发一次 POST，重复点击被拦住", async () => {
    setLocation("tab=finance&mock_user=finance");
    const spy = installMockFetch();
    render(<App />);

    await waitFor(() => expect(bodyRows().length).toBe(8));
    const partialRow = bodyRows().find((row) => (row.textContent ?? "").includes("部分已收"));
    expect(partialRow).toBeTruthy();
    const button = Array.from(partialRow!.querySelectorAll("button")).find(
      (node) => node.textContent === "发起开票",
    ) as HTMLButtonElement;
    expect(button).toBeTruthy();

    button.click();
    button.click();

    await waitFor(() => expect(screen.getByText("¥480,000.00")).toBeTruthy());

    const posts = spy.mock.calls.filter(([, init]) => (init as RequestInit | undefined)?.method === "POST");
    expect(posts.length).toBe(1);
    const body = JSON.parse(String((posts[0][1] as RequestInit).body));
    const partial = PLAN_INSTALLMENTS[2].find((row) => row.status === "partial");
    expect(partial).toBeTruthy();
    expect(body.idempotency_key).toBe(invoiceIdempotencyKey(partial!.id, 2));
    expect(body.idempotency_key.startsWith("inv-")).toBe(true);
    expect(body.idempotency_key.endsWith("-plan-v2")).toBe(true);
    expect(body.installment_ids).toEqual([partial!.id]);
  });

  it("财务加载完成后切换为非负责人：数据清空且不再请求财务接口", async () => {
    setLocation("tab=finance&mock_user=finance");
    const spy = installMockFetch();
    render(<App />);

    await waitFor(() => expect(bodyRows().length).toBe(8));
    const countFinance = () =>
      spy.mock.calls.filter(([input]) => String(input).includes("/finance")).length;
    expect(countFinance()).toBe(1);
    const callsBeforeSwitch = spy.mock.calls.length;

    act(() => setDemoUserKey("sales-other"));

    await screen.findByTestId("no-permission");
    expect(screen.queryByTestId("summary-cards")).toBeNull();
    expect(screen.queryByText("回款与开票")).toBeNull();
    expect(countFinance()).toBe(1);
    expect(spy.mock.calls.length).toBeGreaterThan(callsBeforeSwitch);
  });
});
