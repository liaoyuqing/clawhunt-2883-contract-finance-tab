import { Alert } from "tdesign-react";
import type { PlanVersion } from "../../types";

interface Props {
  plan: PlanVersion;
  currentVersion: number;
}

export function versionBannerText(plan: PlanVersion, currentVersion: number): string {
  return `正在查看历史版本 v${plan.version}（生效于 ${plan.effective_from}，已被 v${currentVersion} 替代），数据为创建时快照，不可发起开票。`;
}

export function VersionBanner({ plan, currentVersion }: Props) {
  return (
    <Alert
      className="finance-version-banner"
      theme="warning"
      data-testid="version-banner"
      message={versionBannerText(plan, currentVersion)}
    />
  );
}

