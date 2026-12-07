import { Button } from "tdesign-react";

export function NoPermission() {
  return (
    <section className="no-permission" data-testid="no-permission">
      <div className="no-permission__code">403</div>
      <h2 className="no-permission__title">无权查看该合同</h2>
      <p className="no-permission__desc">该合同不在你的负责范围。招商顾问与会员经理只能查看本人负责的合同。</p>
      <Button theme="primary" href="/sales/contracts">
        返回合同列表
      </Button>
    </section>
  );
}

