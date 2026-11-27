import Link from "next/link";
import { BrandLogo } from "@/components/brand/logo";

export function Footer() {
  return <footer className="site-footer"><div className="container footer-grid">
    <div><BrandLogo /><p>Rooted in nature. Made for everyday Indian kitchens.</p></div>
    <div><strong>Explore</strong><Link href="/products">Shop products</Link><Link href="/bulk-enquiry">Bulk enquiries</Link></div>
    <div><strong>Account</strong><Link href="/login">Sign in</Link><Link href="/orders">My orders</Link></div>
    <p className="footer-note">© 2026 Virar Organics. Pantry essentials, thoughtfully presented.</p>
  </div></footer>;
}
