"use client";
import { useState } from "react";
import { AddToCartButton } from "./add-to-cart-button";

export function AddProduct({ product }: { product: { productId: string; name: string; pricePaise: number; stock: number; imageUrl: string } }) {
  const [quantity, setQuantity] = useState(1);
  return <div className="purchase-row"><label className="quantity-control">Quantity<input className="input" type="number" inputMode="numeric" min={1} max={product.stock} value={quantity} onChange={(event) => setQuantity(Math.max(1, Math.min(product.stock, Number(event.target.value) || 1)))} /></label><AddToCartButton className="btn" product={product} quantity={quantity} /></div>;
}
