import type { Contract, Role } from "../types";

const FULL_ACCESS: Role[] = ["finance", "admin"];

export function canViewContract(contract: Contract, userId: string): boolean {
  if (FULL_ACCESS.includes(contract.my_role)) return true;
  return contract.owner_id === userId;
}

export function canOperateContract(contract: Contract): boolean {
  return FULL_ACCESS.includes(contract.my_role);
}

export function isReadonlyRole(role: Role): boolean {
  return role === "sales_rep" || role === "member_manager";
}

