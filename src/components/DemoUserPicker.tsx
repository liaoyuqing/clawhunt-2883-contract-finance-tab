import { useEffect, useState } from "react";
import { Select } from "tdesign-react";
import { DEMO_USERS, getDemoUser, setDemoUserKey, subscribeDemoUser } from "../mock/session";

export function DemoUserPicker() {
  const [user, setUser] = useState(getDemoUser);
  useEffect(() => subscribeDemoUser(() => setUser(getDemoUser())), []);
  return (
    <label className="app-topbar__picker">
      <span>演示账号</span>
      <Select
        size="small"
        value={user.key}
        options={DEMO_USERS.map((item) => ({ label: item.name, value: item.key }))}
        onChange={(next) => setDemoUserKey(String(next))}
        style={{ width: 260 }}
      />
    </label>
  );
}

