import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/financeiro")({
  component: () => <Navigate to="/dashboard" replace />,
});
