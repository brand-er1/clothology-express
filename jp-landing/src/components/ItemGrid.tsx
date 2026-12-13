"use client";
import Image from "next/image";
import { goToForm, presetForm } from "./Cta";
import { track } from "@/lib/tracking";

type Item = { name: string; en: string; img?: string; svg?: "skirt" | "coat"; cover?: boolean; dark?: boolean };
const ITEMS: Item[] = [
  { name: "Tシャツ", en: "T-SHIRT", img: "/img/item-tshirt.webp" },
  { name: "ロングTシャツ", en: "LONG SLEEVE", img: "/img/rolled-hem-long-sleeve.webp" },
  { name: "スウェット", en: "SWEAT", img: "/img/item-sweat.webp" },
  { name: "パーカー", en: "HOODIE", img: "/img/hood-pullover.webp" },
  { name: "ジップパーカー", en: "ZIP HOODIE", img: "/img/zip-hoodie-black.webp", cover: true, dark: true },
  { name: "シャツ", en: "SHIRT", img: "/img/hidden-shirt.webp" },
  { name: "パンツ", en: "PANTS", img: "/img/wide-trousers.webp" },
  { name: "スカート", en: "SKIRT", svg: "skirt" },
  { name: "ジャケット", en: "JACKET", img: "/img/work-jacket.webp" },
  { name: "コート", en: "COAT", svg: "coat" },
  { name: "ニット", en: "KNIT", img: "/img/item-knit.webp", cover: true },
  { name: "ユニフォーム", en: "UNIFORM", img: "/img/item-uniform.webp" }
];

const Skirt = () => (<svg viewBox="0 0 64 64" className="h-1/2 w-1/2 text-ink" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M22 10h20l1 6-3 0 10 38H14l10-38h-3z" /><path d="M21 16h22M29 18l-5 36M35 18l5 36M32 18v36" /></svg>);
const Coat = () => (<svg viewBox="0 0 64 64" className="h-1/2 w-1/2 text-ink" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M24 6l8 10 8-10 10 4 4 22-4 2v24H14V34l-4-2 4-22z" /><path d="M32 16v42M24 6l-4 14 6 4-2 6M40 6l4 14-6 4 2 6" /><circle cx="36" cy="34" r="1" fill="currentColor" /><circle cx="36" cy="42" r="1" fill="currentColor" /><circle cx="36" cy="50" r="1" fill="currentColor" /></svg>);

export function ItemGrid() {
  return (
    <ul className="mt-12 grid grid-cols-2 border-l border-t border-line sm:grid-cols-3 lg:grid-cols-4">
      {ITEMS.map((it) => (
        <li key={it.name} className="border-b border-r border-line">
          <button type="button" data-item={it.name} className="group flex w-full flex-col text-left"
            onClick={() => { track("SelectItem", { item: it.name, location: "item_grid" }); presetForm({ item: it.name }); goToForm(); }}>
            <span className={`relative flex aspect-square w-full items-center justify-center overflow-hidden ${it.dark ? "bg-black" : "bg-white"}`}>
              {it.img ? (
                <Image src={it.img} alt={it.name} fill sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 300px"
                  className={`${it.cover ? "object-cover" : "object-contain p-[12%]"} transition-transform duration-500 group-hover:scale-[1.03]`} />
              ) : it.svg === "skirt" ? <Skirt /> : <Coat />}
            </span>
            <span className="flex items-center justify-between gap-2 border-t border-line bg-paper px-3 py-3 sm:px-4 sm:py-3.5">
              <span className="min-w-0">
                <span className="block text-[14px] font-bold leading-snug sm:text-[15px]">{it.name}</span>
                <span className="block truncate font-en text-[10px] tracking-[0.14em] text-sub">{it.en}</span>
              </span>
              <span className="shrink-0 whitespace-nowrap text-[12px] font-bold text-burgundy group-hover:underline" aria-hidden><span className="hidden sm:inline">相談する </span>→</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
