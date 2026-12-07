import { Select } from "tdesign-react";
import type { PlanVersion } from "../../types";

interface Props {
  versions: PlanVersion[];
  value: number | null;
  currentVersion: number | null;
  disabled?: boolean;
  onChange: (version: number) => void;
}

export function PlanVersionSwitch({ versions, value, currentVersion, disabled, onChange }: Props) {
  const options = versions.map((plan) => ({
    label: `v${plan.version}${plan.version === currentVersion ? "（当前）" : "（历史）"}`,
    value: String(plan.version),
  }));
  return (
    <label className="finance-toolbar__field">
      <span className="finance-toolbar__label">计划版本</span>
      <Select
        size="small"
        value={value === null ? undefined : String(value)}
        options={options}
        disabled={disabled}
        onChange={(next) => onChange(Number(next))}
        style={{ width: 180 }}
      />
    </label>
  );
}

