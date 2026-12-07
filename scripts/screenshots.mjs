// 截图脚本：需要本机有 Playwright 与 Chromium（或 Edge）。
// 用法：npm run build && npm run preview 后，另开终端 node scripts/screenshots.mjs
// 可用环境变量 BASE_URL 覆盖预览地址，CHANNEL=msedge 时改用系统 Edge。
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:4173";
const CONTRACT = "3f7a1c62-8d4b-4f2e-9a51-6c0d2b7e9f13";
const PATH = "/sales/contracts/" + CONTRACT;
const SHOTS = "docs/screenshots";
const EXPORTS = "docs/exports";

mkdirSync(SHOTS, { recursive: true });
mkdirSync(EXPORTS, { recursive: true });

async function launch() {
  if (process.env.CHANNEL) return chromium.launch({ channel: process.env.CHANNEL });
  try {
    return await chromium.launch();
  } catch (error) {
    console.warn("bundled chromium unavailable, falling back to msedge:", error.message);
    return chromium.launch({ channel: "msedge" });
  }
}

const browser = await launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, acceptDownloads: true });
const page = await context.newPage();
const failures = [];
page.on("pageerror", (error) => failures.push("pageerror: " + error.message));
page.on("console", (message) => {
  if (message.type() === "error") failures.push("console: " + message.text());
});

async function goto(query, expectText) {
  await page.goto(BASE + PATH + "?" + query, { waitUntil: "networkidle" });
  await page.getByText(expectText, { exact: false }).first().waitFor({ state: "visible" });
}

// 1) 当前版本 v2：汇总卡 + 分期表
await goto("tab=finance", "¥788,000.00");
await page.getByText("已逾期 53 天").first().waitFor();
await page.screenshot({ path: SHOTS + "/01-finance-current-v2.png", fullPage: true });

// 2) 切到 v1 历史版本：下拉选择，走真实交互
await page.locator(".finance-toolbar .t-select").click();
await page.getByText("v1（历史）", { exact: true }).click();
await page.getByText("正在查看历史版本 v1", { exact: false }).waitFor();
await page.waitForFunction(() => document.querySelectorAll("tbody.t-table__body tr").length === 4);
await page.screenshot({ path: SHOTS + "/02-plan-v1-history.png", fullPage: true });
await page.locator(".finance-table").screenshot({ path: SHOTS + "/06-invoice-status-column.png" });

// 3) 回到 v2，表格区域特写：逾期行底色 + 六种状态标签同屏
await page.locator(".finance-toolbar .t-select").click();
await page.getByText("v2（当前）", { exact: true }).click();
await page.waitForFunction(() => document.querySelectorAll("tbody.t-table__body tr").length === 8);
await page.locator(".finance-table").scrollIntoViewIfNeeded();
await page.locator(".finance-table").screenshot({ path: SHOTS + "/03-overdue-and-six-status.png" });

// 4) 非负责人（会员经理）访问：无权限页
await goto("tab=finance&mock_user=sales-other", "无权查看该合同");
await page.screenshot({ path: SHOTS + "/04-no-permission.png", fullPage: true });

// 5) 财务导出历史版本 xlsx：抓到真实下载文件与成功提示
await goto("tab=finance&plan=v1", "正在查看历史版本 v1");
const downloadPromise = page.waitForEvent("download");
await page.getByText("导出 xlsx", { exact: true }).click();
const download = await downloadPromise;
const exportPath = EXPORTS + "/" + download.suggestedFilename();
await download.saveAs(exportPath);
await page.getByText("已导出 " + download.suggestedFilename(), { exact: false }).waitFor();
await page.screenshot({ path: SHOTS + "/05-export-xlsx.png", fullPage: true });

const rows = await page.evaluate(() => document.querySelectorAll("tbody.t-table__body tr").length);
const summary = await page.evaluate(() => {
  const pick = (key) => document.querySelector("[data-testid=summary-" + key + "]").textContent;
  return {
    total: pick("total_fen"),
    received: pick("received_fen"),
    outstanding: pick("outstanding_fen"),
    overdue: pick("overdue_fen"),
    days: pick("max_overdue_days"),
    invoiced: pick("invoiced_fen"),
  };
});

console.log(JSON.stringify({ exportPath, rows, summary, failures }, null, 2));
await browser.close();
if (failures.length) process.exitCode = 1;
