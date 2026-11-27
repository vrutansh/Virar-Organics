import { ProductList } from "@/components/store/product-list";

export default async function Products({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const category = (await searchParams).category ?? "";
  return <main className="container section catalogue-page"><p className="eyebrow">The complete pantry</p><h1>Our organic range</h1><p className="lede">Uncomplicated everyday ingredients, with live availability and clear pricing.</p><ProductList initialCategory={category} /></main>;
}
