import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AuthGate from "./features/auth/AuthGate";
import "./app/styles.css";

const queryClient = new QueryClient();

// En développement, les réponses sont simulées. VITE_MOCKS=false pour parler au vrai backend.
async function start() {
  if (import.meta.env.DEV && import.meta.env.VITE_MOCKS !== "false") {
    const { worker } = await import("./mocks/browser");
    await worker.start({ onUnhandledRequest: "bypass" });
  }
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthGate />
        </BrowserRouter>
      </QueryClientProvider>
    </StrictMode>,
  );
}

start();
