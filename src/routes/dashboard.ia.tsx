import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/ia")({
  component: () => <Navigate to="/dashboard" replace />,
});
