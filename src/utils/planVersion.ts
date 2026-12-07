import type { PlanVersion } from "../types";

/** 请求的版本存在就采用，否则回落到合同当前版本；plan=9 这类地址不会把页面打空。 */
export function resolvePlanVersion(
  versions: PlanVersion[],
  requested: number | null,
  current: number,
): number {
  if (requested !== null && versions.some((plan) => plan.version === requested)) return requested;
  return current;
}
