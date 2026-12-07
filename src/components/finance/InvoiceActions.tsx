import { useRef, useState } from "react";
import { Button } from "tdesign-react";
import type { Installment } from "../../types";
import { createInvoice, errorMessage } from "../../services/contractFinance";

interface Props {
  contractId: string;
  row: Installment;
  planVersion: number;
  readOnlyReason: string | null;
  onIssued: (installmentId: string) => void;
  onShowPayments: (row: Installment) => void;
  onError: (message: string) => void;
}

export function invoiceIdempotencyKey(installmentId: string, planVersion: number): string {
  return "inv-" + installmentId + "-plan-v" + planVersion;
}

export function InvoiceActions({
  contractId,
  row,
  planVersion,
  readOnlyReason,
  onIssued,
  onShowPayments,
  onError,
}: Props) {
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const issued = row.invoice_status === "issued";
  const invoicePending = row.invoice_status === "pending";
  const blockedByRow = issued || invoicePending || row.status === "void" || row.status === "waived";
  const disabled = Boolean(readOnlyReason) || pending || blockedByRow;
  const title =
    readOnlyReason ??
    (issued
      ? "该期已开票"
      : invoicePending
        ? "开票申请处理中，请勿重复提交"
        : row.status === "void"
        ? "作废期次不可开票"
        : row.status === "waived"
          ? "减免期次无需开票"
          : undefined);

  async function handleInvoice() {
    // 连点保护：请求在途时直接忽略，避免重复提交；服务端仍以幂等键兜底。
    if (disabled || inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    try {
      await createInvoice(contractId, [row.id], invoiceIdempotencyKey(row.id, planVersion));
      onIssued(row.id);
    } catch (error) {
      onError(errorMessage(error));
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return (
    <span className="invoice-actions">
      <Button
        size="small"
        variant="text"
        theme="primary"
        loading={pending}
        disabled={disabled}
        title={title}
        onClick={handleInvoice}
      >
        {issued ? "已开票" : "发起开票"}
      </Button>
      <Button size="small" variant="text" onClick={() => onShowPayments(row)}>
        到账明细
      </Button>
    </span>
  );
}
