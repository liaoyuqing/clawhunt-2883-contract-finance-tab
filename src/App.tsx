import { useMemo } from "react";
import { DemoUserPicker } from "./components/DemoUserPicker";
import { ContractDetailPage } from "./pages/ContractDetailPage";
import { parseRoute } from "./utils/urlState";

export default function App() {
  const route = useMemo(() => parseRoute(window.location), []);
  return (
    <div className="app-shell">
      <header className="app-topbar">
        <div className="app-topbar__brand">会员空间 · 销售工作台（演示）</div>
        <DemoUserPicker />
      </header>
      <main className="app-main">
        <ContractDetailPage
          contractId={route.contractId}
          initialTab={route.tab}
          initialPlan={route.plan}
        />
      </main>
    </div>
  );
}

