import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/financeiro")({
  component: () => {
    if (typeof window !== "undefined") {
      import("@/lib/pixel").then(({ trackReportsViewed }) => {
        trackReportsViewed();
      }).catch(err => console.error(err));
    }
    return <Navigate to="/dashboard" replace />;
  },
});
