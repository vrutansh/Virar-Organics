"use client";
import { useState } from "react";
import { ProductImage } from "@/components/store/product-image";
const MAX_IMAGE_BYTES = 750 * 1024;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export function ProductImageInput({ initialValue = "" }: { initialValue?: string }) {
  const [value, setValue] = useState(initialValue); const [fileName, setFileName] = useState(""); const [error, setError] = useState("");
  function selectImage(file?: File) { setError(""); if (!file) return; if (!TYPES.has(file.type)) { setError("Choose a JPG, PNG or WebP image."); return; } if (file.size > MAX_IMAGE_BYTES) { setError("Choose an image smaller than 750 KB."); return; } const reader = new FileReader(); reader.onerror = () => setError("This image could not be read. Please choose another file."); reader.onload = () => { if (typeof reader.result === "string") { setValue(reader.result); setFileName(file.name); } }; reader.readAsDataURL(file); }
  return <div className="product-image-field form-span"><label className="label">Product image<input className="input file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => selectImage(event.target.files?.[0])} required={!value} /><small>{fileName || (value ? "Current image will be kept unless you choose a replacement." : "JPG, PNG or WebP. Maximum 750 KB.")}</small></label><input type="hidden" name="imageUrl" value={value} />{error && <p className="field-error" role="alert">{error}</p>}{value && <div className="image-preview"><ProductImage src={value} alt="Selected product image preview" /></div>}</div>;
}
