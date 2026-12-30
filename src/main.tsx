import { DemoGateWrapper } from "./components/DemoGateWrapper";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DemoGateWrapper><App /></DemoGateWrapper>
  </StrictMode>
);
