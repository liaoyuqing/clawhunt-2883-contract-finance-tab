const cny = new Intl.NumberFormat("zh-CN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 接口一律给分；展示层只在最后一步转元，避免中间浮点误差。 */
export function fenToYuan(fen: number): number {
  return fen / 100;
}

export function formatCny(fen: number, options: { parens?: boolean } = {}): string {
  const negative = fen < 0;
  const body = `¥${cny.format(Math.abs(fen) / 100)}`;
  if (!negative) return body;
  return options.parens ? `（${body}）` : `-${body}`;
}

/** 导出 xlsx 用：数值型单元格必须是元，保留两位小数。 */
export function fenToYuanNumber(fen: number): number {
  return Math.round(fen) / 100;
}

