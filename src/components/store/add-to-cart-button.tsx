"use client";
import { useEffect, useRef, useState } from "react";
import { useCart } from "./cart-context";
type Product = { productId: string; name: string; pricePaise: number; stock: number; imageUrl: string };
export function AddToCartButton({ product, quantity = 1, className = "btn product-add" }: { product: Product; quantity?: number; className?: string }) {
  const { add } = useCart(); const [state, setState] = useState<"idle" | "added" | "limit">("idle"); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  function handleAdd() { if (state === "added") return; const result = add(product, quantity); setState(result.added ? "added" : "limit"); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setState("idle"), result.added ? 1800 : 2200); }
  const unavailable = product.stock === 0; return <button className={`${className} add-cart-button ${state === "added" ? "is-added" : ""}`} disabled={unavailable || state === "added"} onClick={handleAdd} aria-live="polite">{unavailable ? "Unavailable" : state === "added" ? <><span aria-hidden="true">✓</span> Added to basket</> : state === "limit" ? "Stock limit reached" : "Add to basket"}</button>;
}
