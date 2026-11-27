"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "./cart-context";
import { BrandLogo } from "@/components/brand/logo";

type NavigationUser = { name: string; role: "CUSTOMER" | "ADMIN" | "SALES_EXECUTIVE" } | null;

export function Header({ user }: { user: NavigationUser }) {
  const { count } = useCart();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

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
  return <header className="site-header"><nav className="container">
    <BrandLogo />
    <div className="links">
      <Link href="/products">Shop</Link>
      <Link href="/bulk-enquiry">Bulk enquiry</Link>
      {user?.role === "CUSTOMER" && <Link href="/orders">My orders</Link>}
      {workspace && <Link href={workspace}>Workspace</Link>}
      <Link className="cart-link" href="/cart">Basket <span>{count}</span></Link>
      {!user ? <><Link href="/login">Login</Link><Link className="btn secondary" href="/register">Sign up</Link></> : <button className="btn secondary" disabled={loggingOut} onClick={logout}>{loggingOut ? "Logging out…" : "Logout"}</button>}
    </div>
  </nav></header>;
}
