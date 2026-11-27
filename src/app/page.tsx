import Image from "next/image";
import Link from "next/link";
import { ProductList } from "@/components/store/product-list";

const categories = [
  ["Grains", "Everyday foundations"], ["Spices", "Colour and character"], ["Oils", "Slow-pressed essentials"], ["Sweeteners", "Naturally rounded flavour"],
];

export default function Home() {
  return <>
    <section className="hero"><div className="container hero-grid">
      <div className="hero-copy"><p className="eyebrow">Rooted in nature · Made for everyday</p><h1>A pantry with <em>good roots.</em></h1><p>Grains, spices, oils and sweeteners selected for the rhythm of everyday Indian cooking.</p><div className="hero-actions"><Link className="btn accent" href="/products">Shop the collection</Link><Link className="text-link" href="/bulk-enquiry">Planning a bulk order? →</Link></div></div>
      <div className="hero-art" aria-label="Virar Organics pantry collection"><span className="sun-mark"/><Image src="/images/products/organic-brown-rice-pack.webp" alt="Virar Organics organic brown rice pack" width={900} height={900} priority /><Image src="/images/products/cold-pressed-groundnut-oil-pack.webp" alt="Virar Organics groundnut oil bottle" width={900} height={900} priority /></div>
    </div></section>

    <section className="category-strip container" aria-label="Shop by category">{categories.map(([name, description]) => <Link href={`/products?category=${name.toLowerCase()}`} key={name}><span>{name}</span><small>{description}</small></Link>)}</section>

    <section className="section container"><div className="section-heading"><div><p className="eyebrow">The pantry edit</p><h2>Thoughtful staples, ready to cook.</h2></div><Link className="text-link" href="/products">View all products →</Link></div><ProductList limit={4} /></section>

    <section className="editorial-section"><div className="container editorial-grid"><div className="editorial-number">01</div><div><p className="eyebrow">Our point of view</p><h2>Organic should feel ordinary—in the best possible way.</h2></div><p>Virar Organics brings a calm, contemporary lens to the ingredients that already belong in the Indian kitchen. Clear choices, visible availability and a straightforward path from pantry to checkout.</p></div></section>

    <section className="container section"><div className="bulk-banner"><div><p className="eyebrow">For cafés, kitchens and gatherings</p><h2>Need more than a pantry-size order?</h2><p>Tell our sales team what you need and when. Your enquiry becomes a tracked follow-up, not a lost message.</p></div><Link className="btn light" href="/bulk-enquiry">Start a bulk enquiry</Link></div></section>
  </>;
}
