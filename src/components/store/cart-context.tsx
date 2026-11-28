"use client";
import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState } from "react";
export type CartItem = { productId: string; name: string; pricePaise: number; stock: number; imageUrl: string; quantity: number };
type ProductInput = Omit<CartItem, "quantity">;
type AddResult = { added: number; reason?: "STOCK_LIMIT" };
type CartValue = { items: CartItem[]; add: (product: ProductInput, quantity?: number) => AddResult; update: (id: string, quantity: number) => void; remove: (id: string) => void; clear: () => void; count: number; total: number };
type Toast = { id: number; productName: string; quantity: number; error?: boolean };
const Cart = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]); const [ready, setReady] = useState(false); const [toast, setToast] = useState<Toast | null>(null); const itemsRef = useRef(items); const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => { const timer = setTimeout(() => { try { const stored = JSON.parse(localStorage.getItem("virar-cart") || "[]"); setItems(Array.isArray(stored) ? stored : []); } catch { setItems([]); } setReady(true); }, 0); return () => clearTimeout(timer); }, []);
  useEffect(() => { if (ready) localStorage.setItem("virar-cart", JSON.stringify(items)); }, [items, ready]);
  useEffect(() => () => { if (toastTimer.current) clearTimeout(toastTimer.current); }, []);
  function announce(next: Omit<Toast, "id">) { if (toastTimer.current) clearTimeout(toastTimer.current); setToast({ ...next, id: Date.now() }); toastTimer.current = setTimeout(() => setToast(null), next.error ? 3000 : 2200); }
  function add(product: ProductInput, requested = 1): AddResult { const current = itemsRef.current.find((item) => item.productId === product.productId)?.quantity ?? 0; const added = Math.max(0, Math.min(Math.max(1, requested), product.stock - current)); if (!added) { announce({ productName: product.name, quantity: 0, error: true }); return { added: 0, reason: "STOCK_LIMIT" }; } const next = itemsRef.current.some((item) => item.productId === product.productId) ? itemsRef.current.map((item) => item.productId === product.productId ? { ...item, stock: product.stock, quantity: item.quantity + added } : item) : [...itemsRef.current, { ...product, quantity: added }]; itemsRef.current = next; setItems(next); announce({ productName: product.name, quantity: added }); return { added }; }
  const value: CartValue = { items, add, update: (id, quantity) => setItems((old) => old.map((item) => item.productId === id ? { ...item, quantity: Math.max(1, Math.min(quantity, item.stock)) } : item)), remove: (id) => setItems((old) => old.filter((item) => item.productId !== id)), clear: () => setItems([]), count: items.reduce((sum, item) => sum + item.quantity, 0), total: items.reduce((sum, item) => sum + item.pricePaise * item.quantity, 0) };
  return <Cart.Provider value={value}>{children}{toast && <div className={`cart-toast ${toast.error ? "cart-toast-error" : ""}`} role="status" aria-live="polite" aria-atomic="true"><span className="toast-mark" aria-hidden="true">{toast.error ? "!" : "✓"}</span><div><strong>{toast.error ? "Stock limit reached" : `${toast.quantity} × ${toast.productName} added`}</strong><small>{toast.error ? "Your basket already contains the available stock." : "Your basket has been updated."}</small></div><Link href="/cart">View Basket</Link></div>}</Cart.Provider>;
}
export function useCart() { const value = useContext(Cart); if (!value) throw new Error("CartProvider missing"); return value; }
