import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/whatsapp")({
  component: () => <Navigate to="/dashboard" replace />,
});
