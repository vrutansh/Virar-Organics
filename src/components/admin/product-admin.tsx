"use client";
import { FormEvent, useState } from "react";
type Category = { id: string; name: string };
type Product = { id: string; name: string; slug: string; description: string; pricePaise: number; stock: number; imageUrl: string; deletedAt: Date | null; categoryId: string; category: { name: string } };

export function ProductAdmin({ initial, categories }: { initial: Product[]; categories: Category[] }) {
  const [products, setProducts] = useState(initial);
  const [message, setMessage] = useState("");

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const body = { ...Object.fromEntries(values), pricePaise: Math.round(Number(values.get("price")) * 100), stock: Number(values.get("stock")) };
    delete (body as Record<string, unknown>).price;
    const response = await fetch("/api/products", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error);
    setProducts([...products, data]); form.reset(); setMessage("Product added");
  }

  async function edit(product: Product) {
    const name = prompt("Product name", product.name);
    const description = prompt("Description", product.description);
    const price = prompt("Price in rupees", String(product.pricePaise / 100));
    const stock = prompt("Stock", String(product.stock));
    const imageUrl = prompt("Image URL or local path", product.imageUrl);
    const categoryId = prompt(`Category ID (${categories.map((item) => `${item.name}: ${item.id}`).join(", ")})`, product.categoryId);
    if ([name, description, price, stock, imageUrl, categoryId].some((value) => value === null)) return;
    const response = await fetch(`/api/products/${product.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, description, pricePaise: Math.round(Number(price) * 100), stock: Number(stock), imageUrl, categoryId }) });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error);
    const categoryName = categories.find((item) => item.id === categoryId)?.name ?? product.category.name;
    setProducts(products.map((item) => item.id === product.id ? { ...item, ...data, category: { name: categoryName } } : item));
    setMessage("Product updated");
  }

  async function remove(id: string) {
    if (!confirm("Remove this product from the storefront?")) return;
    const response = await fetch(`/api/products/${id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) return setMessage(data.error);
    setProducts(products.filter((item) => item.id !== id)); setMessage("Product removed");
  }

  return <><h1>Products</h1>{message && <p className={message.includes("added") || message.includes("updated") || message.includes("removed") ? "success" : "error"}>{message}</p>}
    <form className="card stack" onSubmit={add}><h2>Add product</h2><div className="grid">
      <input className="input" name="name" placeholder="Name" required /><input className="input" name="slug" placeholder="slug" required />
      <input className="input" name="price" type="number" step=".01" min="0" placeholder="Price ₹" required /><input className="input" name="stock" type="number" min="0" placeholder="Stock" required />
      <select className="input" name="categoryId">{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><input className="input" name="imageUrl" placeholder="/images/product.svg" required />
    </div><textarea className="input" name="description" placeholder="Description" minLength={10} required /><button className="btn">Add</button></form>
    <div style={{ overflowX: "auto", marginTop: 24 }}><table><thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead><tbody>{products.filter((item) => !item.deletedAt).map((item) => <tr key={item.id}><td>{item.name}</td><td>{item.category.name}</td><td>₹{(item.pricePaise / 100).toFixed(2)}</td><td>{item.stock}</td><td style={{ display: "flex", gap: 6 }}><button className="btn secondary" onClick={() => edit(item)}>Edit</button><button className="btn danger" onClick={() => remove(item.id)}>Delete</button></td></tr>)}</tbody></table></div>
  </>;
}
