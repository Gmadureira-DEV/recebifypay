/** User id for data queries — respects admin “view as user” simulation. */
export function getEffectiveUserId(authUserId: string | undefined): string | undefined {
  if (!authUserId) return undefined;
  if (typeof window === "undefined") return authUserId;
  const simulated = localStorage.getItem("admin_view_user_id");
  return simulated || authUserId;
}
