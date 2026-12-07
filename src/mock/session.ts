import type { Role } from "../types";
import { updateQuery } from "../utils/urlState";

export interface DemoUser {
  key: string;
  id: string;
  name: string;
  role: Role;
}

/** 演示账号：仅用于切换登录态观察权限分支，不含任何真实人员信息。 */
export const DEMO_USERS: DemoUser[] = [
  { key: "finance", id: "u-fin-01", name: "财务（可操作）", role: "finance" },
  { key: "sales-owner", id: "u-sales-01", name: "招商顾问（合同负责人）", role: "sales_rep" },
  { key: "sales-other", id: "u-sales-02", name: "会员经理（非负责人）", role: "member_manager" },
  { key: "admin", id: "u-admin-01", name: "管理员", role: "admin" },
];

let overrideKey: string | null = null;
const listeners = new Set<() => void>();

function resolveKey(): string {
  if (overrideKey) return overrideKey;
  const fromUrl = new URLSearchParams(window.location.search).get("mock_user");
  return DEMO_USERS.some((user) => user.key === fromUrl) ? (fromUrl as string) : "finance";
}

export function getDemoUser(): DemoUser {
  const key = resolveKey();
  return DEMO_USERS.find((user) => user.key === key) ?? DEMO_USERS[0];
}

export function setDemoUserKey(key: string): void {
  if (!DEMO_USERS.some((user) => user.key === key)) return;
  overrideKey = key;
  updateQuery({ mock_user: key });
  listeners.forEach((notify) => notify());
}

/** 供测试在两条用例之间复位到 URL 指定的账号。 */
export function resetDemoUser(): void {
  overrideKey = null;
  listeners.forEach((notify) => notify());
}

export function subscribeDemoUser(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

