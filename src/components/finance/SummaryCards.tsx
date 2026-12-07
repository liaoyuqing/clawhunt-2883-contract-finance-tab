import { Button } from "tdesign-react";
import type { FinanceSummary } from "../../types";
import { formatCny } from "../../utils/money";

type CardKey = keyof FinanceSummary;

const CARDS: Array<{ key: CardKey; label: string; kind: "money" | "days"; dangerWhenPositive?: boolean }> = [
  { key: "total_fen", label: "合同总额", kind: "money" },
  { key: "received_fen", label: "已收", kind: "money" },
  { key: "outstanding_fen", label: "未收", kind: "money" },
  { key: "overdue_fen", label: "逾期金额", kind: "money", dangerWhenPositive: true },
  { key: "max_overdue_days", label: "最长逾期天数", kind: "days" },
  { key: "invoiced_fen", label: "已开票金额", kind: "money" },
];

export function formatCardValue(card: (typeof CARDS)[number], summary: FinanceSummary): string {
  if (card.kind === "days") {
    const days = summary.max_overdue_days;
    return days > 0 ? `${days} 天` : "—";
  }
  return formatCny(summary[card.key]);
}

interface Props {
  summary: FinanceSummary | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function SummaryCards({ summary, loading, error, onRetry }: Props) {
  if (error) {
    return (
      <section className="finance-summary" data-testid="summary-error">
        <div className="finance-summary__error">
          汇总加载失败：{error}
          <Button size="small" variant="text" theme="primary" onClick={onRetry}>
            重试
          </Button>
        </div>
      </section>
    );
  }
  return (
    <section className="finance-summary" data-testid="summary-cards">
      {CARDS.map((card) => {
        const danger = card.dangerWhenPositive && summary ? summary.overdue_fen > 0 : false;
        return (
          <div className="finance-summary__card" key={card.key}>
            <div className="finance-summary__label">{card.label}</div>
            <div
              className={danger ? "finance-summary__value is-danger" : "finance-summary__value"}
              data-testid={`summary-${card.key}`}
            >
              {loading || !summary ? "加载中" : formatCardValue(card, summary)}
            </div>
          </div>
        );
      })}
    </section>
  );
}

