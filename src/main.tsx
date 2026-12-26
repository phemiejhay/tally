import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/instrument-sans";
import "./styles/tokens.css";
import "./index.css";
import "./styles/shell.css";
import "./styles/features.css";
import "./styles/customers.css";
import "./styles/reports.css";
import "./styles/auth.css";
import "./styles/pwa.css";
import "./pwa/install";
import { registerServiceWorker } from "./pwa/update";
import { requestPersistentStorage } from "./pwa/storage";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

registerServiceWorker();
requestPersistentStorage();
