// 离线 AC 自测：直接用 Vite 的 SSR 模块加载器 import 页面同款源码（不启浏览器、不联网）。
// 用法：node scripts/verify-ac.mjs   （npm run verify:ac）
import { createServer } from "vite";

const root = process.cwd();
const server = await createServer({
  configFile: false,
  root,
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "silent",
  optimizeDeps: { noDiscovery: true, include: [] },
});

const checks = [];
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  checks.push({ name, ok, actual, expected });
}
function pass(name, detail) {
  checks.push({ name, ok: true, actual: detail, expected: detail });
}

try {
  const finance = await server.ssrLoadModule("/src/mock/finance.ts");
  const status = await server.ssrLoadModule("/src/components/finance/StatusTag.tsx");
  const overdue = await server.ssrLoadModule("/src/utils/overdue.ts");
  const permission = await server.ssrLoadModule("/src/utils/permission.ts");
  const invoice = await server.ssrLoadModule("/src/utils/invoiceStatus.ts");
  const plan = await server.ssrLoadModule("/src/utils/planVersion.ts");
  const banner = await server.ssrLoadModule("/src/utils/versionBanner.ts");

  const { CONTRACT, planRows, summarize } = finance;

  // AC1：两个版本各六项，数值写死，防止实现和数据一起漂移。
  const v2 = summarize(planRows(2));
  check("AC1 v2 合同总额", v2.total_fen, 78_800_000);
  check("AC1 v2 已收", v2.received_fen, 42_000_000);
  check("AC1 v2 未收", v2.outstanding_fen, 34_800_000);
  check("AC1 v2 逾期金额", v2.overdue_fen, 16_800_000);
  check("AC1 v2 最长逾期天数", v2.max_overdue_days, 53);
  check("AC1 v2 已开票", v2.invoiced_fen, 42_000_000);
  check("AC1 v2 分期行数", planRows(2).length, 8);

  const v1 = summarize(planRows(1));
  check("AC1 v1 合同总额", v1.total_fen, 65_000_000);
  check("AC1 v1 已收", v1.received_fen, 45_000_000);
  check("AC1 v1 未收", v1.outstanding_fen, 20_000_000);
  check("AC1 v1 逾期金额", v1.overdue_fen, 0);
  check("AC1 v1 最长逾期天数", v1.max_overdue_days, 0);
  check("AC1 v1 已开票", v1.invoiced_fen, 25_000_000);
  check("AC1 v1 分期行数", planRows(1).length, 4);

  const dates = planRows(2).map((row) => row.due_date);
  const sorted = [...dates].sort();
  check("AC1 v2 行按到期日升序", dates, sorted);

  const invoiceTexts = Object.values(invoice.INVOICE_TEXT);
  check("AC1 开票状态 6 种文案", invoiceTexts, [
    "未开票",
    "开票中",
    "部分开票",
    "已开票",
    "已红冲",
    "已作废",
  ]);
  const usedStatuses = new Set([...planRows(2), ...planRows(1)].map((row) => row.invoice_status));
  check("AC1 mock 覆盖 6 种开票状态", usedStatuses.size, 6);

  // AC2：非法 plan 回落到当前版本，历史版本提示条文案固定。
  const versions = CONTRACT.plan_versions;
  check("AC2 plan=v1 采用历史版本", plan.resolvePlanVersion(versions, 1, 2), 1);
  check("AC2 plan=9 回落到当前版本", plan.resolvePlanVersion(versions, 9, 2), 2);
  check("AC2 无 plan 参数用当前版本", plan.resolvePlanVersion(versions, null, 2), 2);
  check(
    "AC2 v1 提示条文案",
    banner.versionBannerText(versions[0], 2),
    "正在查看历史版本 v1（生效于 2024-03-01，已被 v2 替代），数据为创建时快照，不可发起开票。",
  );

  // AC3：六种标签颜色两两不同，逾期行恰好两行且天数来自接口。
  const meta = status.STATUS_META;
  check("AC3 状态键数量", Object.keys(meta).length, 6);
  check("AC3 颜色去重后数量", new Set(Object.values(meta).map((item) => item.background)).size, 6);
  check("AC3 文案去重后数量", new Set(Object.values(meta).map((item) => item.text)).size, 6);
  check("AC3 逾期行数", planRows(2).filter((row) => overdue.rowIsOverdue(row)).length, 2);
  check(
    "AC3 逾期天数",
    planRows(2).filter((row) => overdue.rowIsOverdue(row)).map((row) => row.overdue_days),
    [53, 7],
  );
  check(
    "AC3 逾期行文案",
    planRows(2).filter((row) => overdue.rowIsOverdue(row)).map((row) => overdue.overdueText(row)),
    ["已逾期 53 天", "已逾期 7 天"],
  );

  // AC4：财务与管理员全量可见，招商顾问/会员经理仅负责人可见。
  const asRole = (myRole, ownerId = CONTRACT.owner_id) => ({ ...CONTRACT, my_role: myRole, owner_id: ownerId });
  check("AC4 财务可见", permission.canViewContract(asRole("finance"), "u-x"), true);
  check("AC4 管理员可见", permission.canViewContract(asRole("admin"), "u-x"), true);
  check("AC4 负责人可见", permission.canViewContract(asRole("sales_rep"), "u-sales-01"), true);
  check("AC4 非负责人不可见", permission.canViewContract(asRole("member_manager"), "u-sales-02"), false);
  check("AC4 非负责人招商顾问不可见", permission.canViewContract(asRole("sales_rep"), "u-sales-02"), false);
  check("AC4 财务可操作", permission.canOperateContract(asRole("finance")), true);
  check("AC4 负责人只读", permission.canOperateContract(asRole("sales_rep")), false);

  pass("AC1-AC4 模块加载", "finance/status/overdue/permission/invoice/plan/banner");
} finally {
  await server.close();
}

for (const item of checks) {
  console.log((item.ok ? "PASS " : "FAIL ") + item.name + " => " + JSON.stringify(item.actual));
  if (!item.ok) console.log("     期望 => " + JSON.stringify(item.expected));
}

const failed = checks.filter((item) => !item.ok).length;
console.log("");
console.log(checks.length - failed + " passed, " + failed + " failed");
process.exitCode = failed === 0 ? 0 : 1;