"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "./cart-context";
import { BrandLogo } from "@/components/brand/logo";

type NavigationUser = { name: string; role: "CUSTOMER" | "ADMIN" | "SALES_EXECUTIVE" } | null;

export function Header({ user }: { user: NavigationUser }) {
  const { count } = useCart();
  const router = useRouter();
  const pathname = usePathname();
  const [loggingOut, setLoggingOut] = useState(false);
  const [basketPulse, setBasketPulse] = useState(false);
  const previousCount = useRef(count);
  useEffect(() => { if (count > previousCount.current) { setBasketPulse(false); const frame = requestAnimationFrame(() => setBasketPulse(true)); const timer = setTimeout(() => setBasketPulse(false), 360); previousCount.current = count; return () => { cancelAnimationFrame(frame); clearTimeout(timer); }; } previousCount.current = count; }, [count]);

  async function logout() {
    setLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed");
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const workspace = user?.role === "ADMIN" ? "/admin" : user?.role === "SALES_EXECUTIVE" ? "/admin/leads" : null;
  const active = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  return <header className="site-header"><nav className="container" aria-label="Primary navigation">
    <BrandLogo />
    <div className="links">
      <Link className={active("/products") ? "active" : ""} aria-current={active("/products") ? "page" : undefined} href="/products">Shop</Link>
      {(!user || user.role === "CUSTOMER") && <Link className={active("/bulk-enquiry") ? "active" : ""} href="/bulk-enquiry">Bulk enquiry</Link>}
      {user?.role === "CUSTOMER" && <Link className={active("/orders") ? "active" : ""} href="/orders">My Orders</Link>}
      {workspace && <Link className={active("/admin") ? "active" : ""} href={workspace}>Workspace</Link>}
      {(!user || user.role === "CUSTOMER") && <Link className={`cart-link ${active("/cart") ? "active" : ""}`} href="/cart">Basket <span className={basketPulse ? "basket-pulse" : ""}>{count}</span></Link>}
      {user && <span className="role-indicator">{user.role === "SALES_EXECUTIVE" ? "Sales Executive" : user.role === "ADMIN" ? "Admin" : "Customer"}</span>}
      {!user ? <><Link href="/login">Login</Link><Link className="btn secondary" href="/register">Sign up</Link></> : <button className="btn secondary" disabled={loggingOut} onClick={logout}>{loggingOut ? "Logging out…" : "Logout"}</button>}
    </div>
  </nav></header>;
}
