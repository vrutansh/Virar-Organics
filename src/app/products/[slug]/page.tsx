import Link from "next/link";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { AddProduct } from "@/components/store/add-product";
import { ProductImage } from "@/components/store/product-image";

export const dynamic = "force-dynamic";
export default async function Product({ params }: { params: Promise<{ slug: string }> }) {
  const product = await db.product.findFirst({ where: { slug: (await params).slug, deletedAt: null }, select: { id: true, name: true, description: true, pricePaise: true, stock: true, imageUrl: true, category: { select: { name: true } } } });
  if (!product) notFound();
  return <main className="container section product-page"><div className="product-detail">
    <div className="product-detail-visual"><ProductImage src={product.imageUrl} alt={product.name} /></div>
    <div className="product-detail-copy"><p className="eyebrow">{product.category.name} · Virar Organics pantry</p><h1>{product.name}</h1><p className="product-description">{product.description}</p><div className="detail-price"><span>₹{(product.pricePaise / 100).toFixed(2)}</span><small>Taxes included</small></div><p className={`availability ${product.stock ? "available" : "unavailable"}`}>{product.stock ? `${product.stock} packs currently available` : "Currently out of stock"}</p><AddProduct product={{ productId: product.id, name: product.name, pricePaise: product.pricePaise, stock: product.stock, imageUrl: product.imageUrl }} /><Link className="text-link" href={`/bulk-enquiry?product=${encodeURIComponent(product.name)}`}>Need this in bulk? Send an enquiry →</Link></div>
  </div></main>;
}
