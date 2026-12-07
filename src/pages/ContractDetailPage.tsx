import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Button, Loading, Tabs } from "tdesign-react";
import type { Contract, FinancePayload, Installment, PaymentItem, Role } from "../types";
import { errorMessage, getContract, getFinance, getPayments } from "../services/contractFinance";
import { canOperateContract, canViewContract } from "../utils/permission";
import { resolvePlanVersion } from "../utils/planVersion";
import { getDemoUser, subscribeDemoUser, type DemoUser } from "../mock/session";
import { updateQuery } from "../utils/urlState";
import { formatCny } from "../utils/money";
import { formatDateTime } from "../utils/datetime";
import { exportInstallmentsXlsx } from "../utils/xlsx";
import { InstallmentTable } from "../components/finance/InstallmentTable";
import { NoPermission } from "../components/finance/NoPermission";
import { PlanVersionSwitch } from "../components/finance/PlanVersionSwitch";
import { SummaryCards } from "../components/finance/SummaryCards";
import { VersionBanner } from "../components/finance/VersionBanner";

type Loadable<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "error"; message: string };

const ROLE_TEXT: Record<Role, string> = {
  sales_rep: "招商顾问",
  member_manager: "会员经理",
  finance: "财务",
  admin: "管理员",
};

interface Props {
  contractId: string;
  initialTab: string;
  initialPlan: number | null;
}

function useDemoUser(): DemoUser {
  const [user, setUser] = useState<DemoUser>(getDemoUser);
  useEffect(() => subscribeDemoUser(() => setUser(getDemoUser())), []);
  return user;
}

export function ContractDetailPage({ contractId, initialTab, initialPlan }: Props) {
  const user = useDemoUser();
  const [contract, setContract] = useState<Loadable<Contract>>({ status: "loading" });
  const [finance, setFinance] = useState<Loadable<FinancePayload>>({ status: "loading" });
  const [planVersion, setPlanVersion] = useState<number | null>(initialPlan);
  const [tab, setTab] = useState(initialTab === "finance" ? "finance" : "overview");
  const [reloadToken, setReloadToken] = useState(0);
  const [notice, setNotice] = useState<{ theme: "success" | "error"; text: string } | null>(null);
  const [payments, setPayments] = useState<{ row: Installment; items: PaymentItem[] } | null>(null);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);
  const requestSeq = useRef(0);

  useEffect(() => {
    let alive = true;
    setContract({ status: "loading" });
    getContract(contractId)
      .then((data) => {
        if (alive) setContract({ status: "ready", data });
      })
      .catch((error) => {
        if (alive) setContract({ status: "error", message: errorMessage(error) });
      });
    return () => {
      alive = false;
    };
  }, [contractId, user.id, reloadToken]);

  const readyContract = contract.status === "ready" ? contract.data : null;
  const versions = readyContract ? readyContract.plan_versions : [];
  const currentVersion = readyContract ? readyContract.current_plan_version : null;
  const effectivePlan = readyContract
    ? resolvePlanVersion(versions, planVersion, readyContract.current_plan_version)
    : null;
  const viewable = readyContract ? canViewContract(readyContract, user.id) : false;
  // 权限判定通过之前不发起任何分期/财务请求；false 时下面的 effect 直接返回。
  const mayReadFinance = Boolean(readyContract && viewable && effectivePlan !== null && tab === "finance");

  useEffect(() => {
    if (!mayReadFinance || effectivePlan === null) return;
    const seq = ++requestSeq.current;
    setFinance({ status: "loading" });
    getFinance(contractId, effectivePlan)
      .then((data) => {
        if (seq === requestSeq.current) setFinance({ status: "ready", data });
      })
      .catch((error) => {
        if (seq === requestSeq.current) setFinance({ status: "error", message: errorMessage(error) });
      });
  }, [contractId, mayReadFinance, effectivePlan, reloadToken]);

  // 无权限时不仅不渲染，还要把此前可能加载过的财务数据从内存里清掉，避免账号切换后残留。
  useEffect(() => {
    if (!readyContract || viewable) return;
    requestSeq.current += 1;
    setFinance({ status: "loading" });
    setPayments(null);
    setPaymentsError(null);
  }, [readyContract, viewable]);

  const handlePlanChange = useCallback((version: number) => {
    setPlanVersion(version);
    setPayments(null);
    setNotice(null);
    updateQuery({ plan: "v" + version });
  }, []);

  const handleIssued = useCallback((installmentId: string) => {
    setFinance((prev) => {
      if (prev.status !== "ready") return prev;
      const target = prev.data.installments.find((row) => row.id === installmentId);
      const delta = target ? target.due_fen - target.invoiced_fen : 0;
      return {
        status: "ready",
        data: {
          summary: { ...prev.data.summary, invoiced_fen: prev.data.summary.invoiced_fen + delta },
          installments: prev.data.installments.map((row) =>
            row.id === installmentId
              ? { ...row, invoice_status: "issued" as const, invoiced_fen: row.due_fen }
              : row,
          ),
        },
      };
    });
    setNotice({ theme: "success", text: "开票申请已提交，该期开票状态已更新" });
  }, []);

  const handleShowPayments = useCallback((row: Installment) => {
    setPayments({ row, items: [] });
    setPaymentsError(null);
    getPayments(row.id)
      .then((result) => setPayments({ row, items: result.items }))
      .catch((error) => setPaymentsError(errorMessage(error)));
  }, []);

  const handleExport = useCallback(() => {
    if (!readyContract || finance.status !== "ready" || effectivePlan === null) return;
    const plan = versions.find((item) => item.version === effectivePlan);
    try {
      const fileName = exportInstallmentsXlsx({
        contractNo: readyContract.no,
        version: effectivePlan,
        currentVersion: readyContract.current_plan_version,
        effectiveFrom: plan ? plan.effective_from : "",
        rows: finance.data.installments,
      });
      setNotice({ theme: "success", text: "已导出 " + fileName });
    } catch (error) {
      setNotice({ theme: "error", text: errorMessage(error) });
    }
  }, [readyContract, finance, effectivePlan, versions]);

  if (!contractId) {
    return (
      <div className="page-error" data-testid="route-error">
        未匹配到合同路由，页面地址应为 /sales/contracts/&#123;合同ID&#125;?tab=finance
      </div>
    );
  }

  if (contract.status === "loading") {
    return (
      <div className="page-loading">
        <Loading loading text="合同加载中" />
      </div>
    );
  }

  if (contract.status === "error") {
    return (
      <div className="page-error" data-testid="contract-error">
        <p>合同加载失败：{contract.message}</p>
        <Button theme="primary" onClick={() => setReloadToken((token) => token + 1)}>
          重试
        </Button>
      </div>
    );
  }

  if (!readyContract || !viewable) {
    return <NoPermission />;
  }

  const historyPlan = versions.find((plan) => plan.version === effectivePlan) ?? null;
  const isHistory = effectivePlan !== readyContract.current_plan_version;
  const financeReady = finance.status === "ready" ? finance.data : null;

  return (
    <div className="contract-page">
      <header className="page-header">
        <div className="page-header__crumb">销售管理 / 合同 / {readyContract.no}</div>
        <h1 className="page-header__title">{readyContract.title}</h1>
        <div className="page-header__meta">
          合同编号 {readyContract.no} · 当前用户 {user.name}（{ROLE_TEXT[readyContract.my_role]}）
        </div>
      </header>

      <Tabs
        value={tab}
        onChange={(value) => {
          const next = String(value);
          setTab(next);
          updateQuery({ tab: next });
        }}
        list={[
          {
            value: "overview",
            label: "合同概览",
            panel: (
              <div className="tab-stub-note">
                合同概览、条款与附件由合同详情页的既有标签页提供；本仓库交付「回款与开票」标签页。
              </div>
            ),
          },
          {
            value: "finance",
            label: "回款与开票",
            panel: (
              <>
                <div className="finance-toolbar">
            <PlanVersionSwitch
              versions={versions}
              value={effectivePlan}
              currentVersion={currentVersion}
              disabled={finance.status !== "ready"}
              onChange={handlePlanChange}
            />
            <Button
              theme="default"
              variant="outline"
              disabled={finance.status !== "ready"}
              onClick={handleExport}
            >
              导出 xlsx
            </Button>
          </div>

          {notice ? (
            <Alert
              className="finance-notice"
              theme={notice.theme}
              message={notice.text}
              close
              onClose={() => setNotice(null)}
            />
          ) : null}

          {isHistory && historyPlan && currentVersion !== null ? (
            <VersionBanner plan={historyPlan} currentVersion={currentVersion} />
          ) : null}

          <SummaryCards
            summary={financeReady ? financeReady.summary : null}
            loading={finance.status === "loading"}
            error={finance.status === "error" ? finance.message : null}
            onRetry={() => setReloadToken((token) => token + 1)}
          />

          <InstallmentTable
            rows={financeReady ? financeReady.installments : []}
            loading={finance.status === "loading"}
            error={finance.status === "error" ? finance.message : null}
            onRetry={() => setReloadToken((token) => token + 1)}
            showActions={canOperateContract(readyContract)}
            contractId={contractId}
            planVersion={effectivePlan ?? 0}
            readOnlyReason={isHistory ? "历史版本不可操作" : null}
            onIssued={handleIssued}
            onShowPayments={handleShowPayments}
            onActionError={(message) => setNotice({ theme: "error", text: message })}
          />

          {payments ? (
            <PaymentsPanel
              row={payments.row}
              items={payments.items}
              error={paymentsError}
              onClose={() => setPayments(null)}
            />
          ) : null}
              </>
            ),
          },
        ]}
      />
    </div>
  );
}

function PaymentsPanel({
  row,
  items,
  error,
  onClose,
}: {
  row: Installment;
  items: PaymentItem[];
  error: string | null;
  onClose: () => void;
}) {
  return (
    <section className="payments-panel" data-testid="payments-panel">
      <div className="payments-panel__head">
        <h3>
          到账明细 · 第 {row.seq} 期 {row.fee_type}
        </h3>
        <Button size="small" variant="text" onClick={onClose}>
          收起
        </Button>
      </div>
      {error ? <div className="payments-panel__error">{error}</div> : null}
      {!error && items.length === 0 ? (
        <div className="payments-panel__empty">该期暂无到账记录</div>
      ) : null}
      {items.length > 0 ? (
        <table className="payments-table">
          <thead>
            <tr>
              <th>到账时间</th>
              <th>金额</th>
              <th>渠道</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{formatDateTime(item.paid_at)}</td>
                <td className="is-amount">{formatCny(item.amount_fen)}</td>
                <td>{item.channel}</td>
                <td>{item.remark}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}
