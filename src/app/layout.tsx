import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/components/store/cart-context";
import { Header } from "@/components/store/header";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Virar Organics", description: "Honest organic staples, delivered fresh." };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return <html lang="en"><body><CartProvider><Header user={user ? { name: user.name, role: user.role } : null} />{children}</CartProvider></body></html>;
}
