import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useEffect } from "react";

function FinanceiroRedirect() {
  useEffect(() => {
    import("@/lib/pixel").then(({ trackReportsViewed }) => {
      trackReportsViewed();
    }).catch(err => console.error(err));
  }, []);

  return <Navigate to="/dashboard" replace />;
}

export const Route = createFileRoute("/dashboard/financeiro")({
  component: FinanceiroRedirect,
});
