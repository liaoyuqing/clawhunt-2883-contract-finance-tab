import { Button, Table } from "tdesign-react";
import type { PrimaryTableCol } from "tdesign-react/es/table/type";
import type { Installment } from "../../types";
import { formatCny } from "../../utils/money";
import { overdueText, rowIsOverdue } from "../../utils/overdue";
import { InvoiceActions } from "./InvoiceActions";
import { StatusTag } from "./StatusTag";
import { INVOICE_TEXT } from "../../utils/invoiceStatus";

interface Props {
  rows: Installment[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  showActions: boolean;
  contractId: string;
  planVersion: number;
  readOnlyReason: string | null;
  onIssued: (installmentId: string) => void;
  onShowPayments: (row: Installment) => void;
  onActionError: (message: string) => void;
}

export function InstallmentTable({
  rows,
  loading,
  error,
  onRetry,
  showActions,
  contractId,
  planVersion,
  readOnlyReason,
  onIssued,
  onShowPayments,
  onActionError,
}: Props) {
  const columns: PrimaryTableCol<Installment>[] = [
    { colKey: "seq", title: "期次", width: 72 },
    { colKey: "fee_type", title: "费用类型", width: 200, ellipsis: true },
    {
      colKey: "period",
      title: "周期",
      width: 210,
      cell: ({ row }) => row.period_start + " ~ " + row.period_end,
    },
    {
      colKey: "due_date",
      title: "到期日（升序）",
      width: 160,
      cell: ({ row }) => (
        <div>
          <div>{row.due_date}</div>
          {rowIsOverdue(row) ? <div className="finance-due--overdue">{overdueText(row)}</div> : null}
        </div>
      ),
    },
    {
      colKey: "due_fen",
      title: "应收",
      width: 140,
      align: "right",
      cell: ({ row }) => formatCny(row.due_fen),
    },
    {
      colKey: "received_fen",
      title: "已收",
      width: 140,
      align: "right",
      cell: ({ row }) => formatCny(row.received_fen),
    },
    {
      colKey: "status",
      title: "状态",
      width: 110,
      cell: ({ row }) => <StatusTag status={row.status} />,
    },
    {
      colKey: "invoice_status",
      title: "开票状态",
      width: 110,
      cell: ({ row }) => (
        <span
          className={"invoice-status is-" + row.invoice_status}
          data-testid="invoice-status"
          data-invoice-status={row.invoice_status}
        >
          {INVOICE_TEXT[row.invoice_status]}
        </span>
      ),
    },
  ];

  if (showActions) {
    columns.push({
      colKey: "actions",
      title: "操作",
      width: 180,
      cell: ({ row }) => (
        <InvoiceActions
          contractId={contractId}
          row={row}
          planVersion={planVersion}
          readOnlyReason={readOnlyReason}
          onIssued={onIssued}
          onShowPayments={onShowPayments}
          onError={onActionError}
        />
      ),
    });
  }

  const emptyNode = error ? (
    <div className="finance-table-error">
      <span>分期加载失败：{error}</span>
      <Button size="small" variant="text" theme="primary" onClick={onRetry}>
        重试
      </Button>
    </div>
  ) : (
    <span className="finance-table-empty">该计划版本暂无分期</span>
  );

  return (
    <Table<Installment>
      className="finance-table"
      data={error ? [] : rows}
      columns={columns}
      rowKey="id"
      loading={loading}
      bordered
      hover
      size="medium"
      empty={emptyNode}
      rowClassName={({ row }) => (rowIsOverdue(row) ? "finance-row--overdue" : "")}
    />
  );
}
