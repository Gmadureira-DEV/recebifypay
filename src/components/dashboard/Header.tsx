// DashboardHeader: "Page header" inline — exatamente como a UI Preview
// Não é uma barra sticky separada. É renderizado dentro de rp-main, dentro da page-header.
export function DashboardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        <h2 style={{ fontSize: "1.45rem", fontWeight: 700 }}>{title}</h2>
        {subtitle && <p style={{ fontSize: "0.85rem", color: "var(--fg-muted)" }}>{subtitle}</p>}
      </div>
      {action && <div style={{ display: "flex", gap: 12 }}>{action}</div>}
    </div>
  );
}
