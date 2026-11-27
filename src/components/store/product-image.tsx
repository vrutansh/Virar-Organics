"use client";

import type { CSSProperties } from "react";
import Image from "next/image";

export function ProductImage({ src, alt, className, style }: { src: string; alt: string; className?: string; style?: CSSProperties }) {
  return <Image src={src} alt={alt} width={1200} height={900} className={className} style={style} onError={(event) => {
    event.currentTarget.onerror = null;
    event.currentTarget.src = "/images/product.svg";
  }} />;
}
