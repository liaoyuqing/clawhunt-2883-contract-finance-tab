import { Alert } from "tdesign-react";
import type { PlanVersion } from "../../types";
import { versionBannerText } from "../../utils/versionBanner";

interface Props {
  plan: PlanVersion;
  currentVersion: number;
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
