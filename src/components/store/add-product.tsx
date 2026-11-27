"use client";
import { useState } from "react";
import { useCart } from "./cart-context";

export function AddProduct({ product }: { product: { productId: string; name: string; pricePaise: number; stock: number; imageUrl: string } }) {
  const { add } = useCart();
  const [quantity, setQuantity] = useState(1);
  return <div className="purchase-row"><label className="quantity-control">Quantity<input className="input" type="number" min={1} max={product.stock} value={quantity} onChange={(event) => setQuantity(Math.max(1, Math.min(product.stock, Number(event.target.value))))} /></label><button className="btn" disabled={!product.stock} onClick={() => { for (let index = 0; index < quantity; index++) add(product); }}>{product.stock ? "Add to basket" : "Currently unavailable"}</button></div>;
}
