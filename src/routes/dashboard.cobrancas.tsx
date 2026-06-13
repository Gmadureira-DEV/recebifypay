import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/cobrancas")({
  component: () => <Navigate to="/dashboard" replace />,
});
