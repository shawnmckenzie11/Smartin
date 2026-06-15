import * as React from "react";
import { createRoot } from "react-dom/client";
import { SmartinPanel } from "./SmartinPanel";

/* global Office */

Office.onReady((info) => {
  if (info.host === Office.HostType.Outlook) {
    const container = document.getElementById("root");
    if (container) {
      const root = createRoot(container);
      root.render(<SmartinPanel />);
    }
  }
});
