"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const adminLinks = [["Overview", "/admin"], ["Products", "/admin/products"], ["Orders", "/admin/orders"], ["Leads", "/admin/leads"], ["Today's follow-ups", "/admin/leads/follow-ups"]] as const;
const salesLinks = [["Leads", "/admin/leads"], ["Today's follow-ups", "/admin/leads/follow-ups"]] as const;

export function WorkspaceSidebar({ role }: { role: "ADMIN" | "SALES_EXECUTIVE" }) {
  const pathname = usePathname();
  const links = role === "ADMIN" ? adminLinks : salesLinks;
  return <aside className="sidebar"><div className="workspace-identity"><strong>{role === "ADMIN" ? "Admin workspace" : "Sales workspace"}</strong><span>{role === "ADMIN" ? "Administrator" : "Sales Executive"}</span></div><nav aria-label="Workspace navigation">{links.map(([label, href]) => {
    const active = pathname === href;
    return <Link key={href} className={active ? "active" : ""} aria-current={active ? "page" : undefined} href={href}>{label}</Link>;
  })}</nav></aside>;
}
