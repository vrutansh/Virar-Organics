import { requireUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { WorkspaceSidebar } from "@/components/admin/workspace-sidebar";
export const dynamic = "force-dynamic";
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  let user;
  try { user = await requireUser(["ADMIN", "SALES_EXECUTIVE"]); } catch { redirect("/login"); }
  return <div className="admin-shell"><WorkspaceSidebar role={user.role === "ADMIN" ? "ADMIN" : "SALES_EXECUTIVE"} /><main className="admin-main">{children}</main></div>;
}
