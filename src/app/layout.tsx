import type { Metadata } from "next";
import "./globals.css";
import "./workspace.css";
import { CartProvider } from "@/components/store/cart-context";
import { Header } from "@/components/store/header";
import { currentUser } from "@/lib/auth";
import { Footer } from "@/components/store/footer";

export const metadata: Metadata = { title: { default: "Virar Organics", template: "%s · Virar Organics" }, description: "Rooted in nature. Made for everyday Indian kitchens." };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return <html lang="en"><body><CartProvider><Header user={user ? { name: user.name, role: user.role } : null} />{children}<Footer /></CartProvider></body></html>;
}
