// 校验导出的 xlsx：表头、版本说明、金额是否为数值型、合计是否等于接口汇总。
// 用法：node scripts/verify-export.mjs [xlsx 路径]
import * as XLSX from "xlsx";
import { readFileSync } from "node:fs";

const file = process.argv[2] || "docs/exports/contract-HT-2025-0031-plan-v1.xlsx";
const workbook = XLSX.read(readFileSync(file), { type: "buffer" });
const sheetName = workbook.SheetNames[0];
const sheet = workbook.Sheets[sheetName];
const rows = XLSX.utils.sheet_to_json(sheet, { range: 3 });

const checks = [];
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  checks.push({ name, ok, actual, expected });
};

const sum = (key) => rows.reduce((total, row) => total + Number(row[key] ?? 0), 0);

check("工作表名", sheetName, "v1");
check("第 2 行版本说明", sheet.A2.v, "历史版本快照（生效于 2024-03-01，当前版本 v2）");
check("第 4 行表头", [sheet.A4.v, sheet.E4.v, sheet.F4.v], ["期次", "应收(元)", "已收(元)"]);
check("数据行数", rows.length, 4);
check("应收单元格类型", sheet.E5.t, "n");
check("应收合计(元)", sum("应收(元)"), 650000);
check("已收合计(元)", sum("已收(元)"), 450000);
check("首期应收(元)", rows[0]["应收(元)"], 250000);

console.log("文件：" + file);
console.log(["期次", "费用类型", "到期日", "应收(元)", "已收(元)", "状态", "开票状态"].join(" | "));
for (const row of rows) {
  console.log(
    [row["期次"], row["费用类型"], row["到期日"], row["应收(元)"], row["已收(元)"], row["状态"], row["开票状态"]].join(" | "),
  );
}
console.log("");
for (const item of checks) {
  console.log((item.ok ? "PASS " : "FAIL ") + item.name + " => " + JSON.stringify(item.actual));
}
const failed = checks.filter((item) => !item.ok).length;
console.log("");
console.log(failed === 0 ? "ALL " + checks.length + " CHECKS PASSED" : failed + " CHECK(S) FAILED");
process.exitCode = failed === 0 ? 0 : 1;

