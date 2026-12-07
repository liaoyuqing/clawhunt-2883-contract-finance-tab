import { createRoot } from "react-dom/client";
import "tdesign-react/es/style/index.css";
import "./styles/finance.css";
import App from "./App";
import { mockFetch } from "./mock/server";

// 演示模式：/api 请求交给接口桩；VITE_USE_MOCK=false 时发给真实网关。
if (import.meta.env.VITE_USE_MOCK !== "false") {
  const nativeFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    if (url.startsWith("/api/")) return mockFetch(input, init);
    return nativeFetch(input, init);
  };
}

const container = document.getElementById("root");
if (!container) throw new Error("#root not found");
createRoot(container).render(<App />);

