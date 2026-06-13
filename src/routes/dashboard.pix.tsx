import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/dashboard/pix")({
  component: () => <Navigate to="/dashboard" replace />,
});
