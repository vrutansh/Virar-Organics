import Link from "next/link";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return <Link className="brand-logo" href="/" aria-label="Virar Organics home">
    <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 8h8l8 27L32 8h8L27 42h-7L8 8Z"/><path d="M25 8c6 1 10 5 11 10-6 0-10-3-11-10Zm-2 8c-5 1-8 4-9 9 5 0 8-3 9-9Z"/></svg>
    {!compact && <span><strong>VIRAR</strong><small>ORGANICS</small></span>}
  </Link>;
}
