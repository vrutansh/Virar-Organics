"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useCart } from "./cart-context";
import { ProductImage } from "./product-image";

type Product = { id: string; name: string; slug: string; description: string; pricePaise: number; stock: number; imageUrl: string; category: { name: string; slug: string } };

export function ProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState<{ name: string; slug: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { add } = useCart();

  const loadProducts = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/products?q=${encodeURIComponent(query)}&category=${encodeURIComponent(category)}`, { signal, cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not load products");
      setProducts(data);
      if (!category) setCategories((old) => [...new Map([...old, ...data.map((product: Product) => product.category)].map((item) => [item.slug, item])).values()]);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      setProducts([]);
      setError(caught instanceof Error ? caught.message : "Could not load products");
    } finally {
      setLoading(false);
    }
  }, [query, category]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => loadProducts(controller.signal), 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [loadProducts, attempt]);

  return <>
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 24 }}>
      <input className="input" aria-label="Search products" placeholder="Search organic products…" value={query} onChange={(event) => setQuery(event.target.value)} style={{ maxWidth: 500 }} />
      <select className="input" aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)} style={{ maxWidth: 240 }}>
        <option value="">All categories</option>{categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
      </select>
    </div>
    {loading && !products.length && <div className="card" role="status">Loading products…</div>}
    {loading && products.length > 0 && <p className="badge" role="status">Updating results…</p>}
    {!loading && error && <div className="error"><p>{error}</p><button className="btn" onClick={() => setAttempt((value) => value + 1)}>Retry</button></div>}
    {!error && products.length > 0 && <div className="grid">{products.map((product) => <article className="card" key={product.id}>
      <Link href={`/products/${product.slug}`}><ProductImage className="product-img" src={product.imageUrl} alt={product.name} /><span className="badge" style={{ marginTop: 12 }}>{product.category.name}</span><h2>{product.name}</h2></Link>
      <p>{product.description.slice(0, 100)}</p><p className="price">₹{(product.pricePaise / 100).toFixed(2)}</p>
      <p>{product.stock ? `${product.stock} available` : "Out of stock"}</p>
      <button className="btn" disabled={!product.stock} onClick={() => add({ productId: product.id, name: product.name, pricePaise: product.pricePaise, stock: product.stock, imageUrl: product.imageUrl })}>Add to cart</button>
    </article>)}</div>}
    {!loading && !error && !products.length && <div className="card"><p>No products match this search.</p></div>}
  </>;
}
