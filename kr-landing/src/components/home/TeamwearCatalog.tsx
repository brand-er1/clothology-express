"use client";
import { useEffect, useState } from "react";
import { presetForm, goToForm } from "../Cta";
import { track } from "@/lib/tracking";
import { CATALOG_ITEMS } from "@/lib/inquiry";
import type { CartLine } from "@/lib/form-questions";
import Image from "next/image";

const PRODUCTS: { name: (typeof CATALOG_ITEMS)[number]; spec: string; images: string[] }[] = [
  {
    "name": "라운드 반팔 티셔츠",
    "spec": "기본 라운드넥 반팔 티셔츠",
    "images": [
      "/img/teamwear/tshirt-gray-front.webp",
      "/img/teamwear/tshirt-white-front.webp",
      "/img/teamwear/tshirt-black-front.png"
    ]
  },
  {
    "name": "카라 반팔 티셔츠",
    "spec": "카라가 있는 단정한 폴로셔츠",
    "images": [
      "/img/teamwear/polo-gray-front.webp",
      "/img/teamwear/polo-white.png",
      "/img/teamwear/polo-black-front.webp"
    ]
  },
  {
    "name": "단체 맨투맨",
    "spec": "두께감 있는 기본 맨투맨",
    "images": [
      "/img/teamwear/sweatshirt-gray-front.webp",
      "/img/teamwear/sweatshirt-white-front.webp",
      "/img/teamwear/sweatshirt-black-front.webp"
    ]
  },
  {
    "name": "하프팬츠",
    "spec": "여름 단체복용 하프팬츠",
    "images": [
      "/img/teamwear/shorts-gray-front.webp",
      "/img/teamwear/shorts-white-front.webp",
      "/img/teamwear/shorts-black-front.webp"
    ]
  },
  {
    "name": "단체 후드티",
    "spec": "기본 후드티",
    "images": [
      "/img/teamwear/hoodie-gray-front.webp",
      "/img/teamwear/hoodie-white-front.webp",
      "/img/teamwear/hoodie-black-front.webp"
    ]
  },
  {
    "name": "후드 집업",
    "spec": "앞지퍼가 있는 후드집업",
    "images": [
      "/img/teamwear/ziphoodie-gray-front.webp",
      "/img/teamwear/ziphoodie-white-front.webp",
      "/img/teamwear/ziphoodie-black-front.webp"
    ]
  }
];
const COLORS: [string, string][] = [["그레이", "#8f8f8f"], ["화이트", "#ffffff"], ["블랙", "#1c1c1c"]];
const SIZES = ["사이즈 혼합", "XS", "S", "M", "L", "XL", "2XL", "3XL"];
const KEY = "brander_kr_cart_v1";

export function TeamwearCatalog() {
  const [color, setColor] = useState<Record<string, number>>({});
  const [cart, setCart] = useState<CartLine[]>([]);
  const [added, setAdded] = useState("");
  useEffect(() => { try { const c = JSON.parse(localStorage.getItem(KEY) || "[]"); if (Array.isArray(c)) setCart(c); } catch {} }, []);
  const save = (c: CartLine[]) => { setCart(c); try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} };
  const upd = (i: number, p: Partial<CartLine>) => save(cart.map((l, j) => (j === i ? { ...l, ...p } : l)));
  const total = cart.reduce((n, l) => n + l.qty, 0);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
      <div>
        <p className="text-[15px] font-bold">기성품 카탈로그 <span className="ml-1 text-[13px] font-normal text-sub">컬러를 고르고 견적에 담아 주세요</span></p>
        <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
          {PRODUCTS.map((p) => {
            const ci = color[p.name] ?? 0;
            return (
              <li key={p.name} className="flex flex-col rounded-2xl border border-line bg-white p-3">
                <div className="relative aspect-square overflow-hidden rounded-xl bg-white"><Image src={p.images[ci]} alt={`${p.name} ${COLORS[ci][0]} 디자인`} fill sizes="(max-width:768px) 50vw, 230px" className="object-contain p-[5%]" /></div>
                <b className="mt-3 text-[15px]">{p.name}</b>
                <span className="text-[13px] text-sub">{p.spec}</span>
                <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={`${p.name} 컬러`}>
                  {COLORS.map(([n, c], j) => (
                    <button key={n} type="button" title={n} aria-label={n} aria-pressed={ci === j} onClick={() => setColor((x) => ({ ...x, [p.name]: j }))}
                      className={`relative h-7 w-7 rounded-full border border-[#9a918c] after:absolute after:-inset-2 after:content-[''] ${ci === j ? "outline outline-2 outline-offset-2 outline-burgundy" : ""}`} style={{ background: c }} />
                  ))}
                </div>
                <button type="button" className="mt-auto min-h-[44px] rounded-xl border border-ink pt-0 text-[14px] font-bold hover:bg-ink hover:text-white [margin-top:12px]"
                  onClick={() => { save([...cart, { item: p.name, color: COLORS[ci][0], size: SIZES[0], qty: 20 }]); setAdded(p.name); track("SelectItem", { item: p.name, location: "teamwear_catalog" }); setTimeout(() => setAdded(""), 1500); }}>
                  {added === p.name ? "담았습니다 ✓" : "견적에 담기"}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="self-start rounded-2xl border border-line bg-white p-5 lg:sticky lg:top-36">
        <p className="flex justify-between text-[16px] font-bold"><span>견적 바구니</span><span className="text-burgundy">{cart.length}개 품목 · {total}장</span></p>
        {cart.length ? (
          <ul className="mt-3">
            {cart.map((l, i) => (
              <li key={i} className="grid grid-cols-[1fr_auto_auto] items-center gap-2 border-b border-line py-3 text-[14px]">
                <span className="col-span-3"><b>{l.item}</b> · {l.color}</span>
                <select aria-label="사이즈" className="field min-h-[44px] py-1 text-[15px]" value={l.size} onChange={(e) => upd(i, { size: e.target.value })}>{SIZES.map((s) => <option key={s}>{s}</option>)}</select>
                <input aria-label="수량" type="number" min={1} className="field min-h-[44px] w-[88px] py-1" value={l.qty} onChange={(e) => upd(i, { qty: Math.max(1, Number(e.target.value) || 1) })} />
                <button type="button" aria-label="삭제" className="h-11 w-11 text-lg text-sub" onClick={() => save(cart.filter((_, j) => j !== i))}>×</button>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-[14px] text-sub">카탈로그에서 품목을 담아 주세요.</p>}
        <button type="button" className="btn-primary mt-4 w-full" onClick={() => { track("CtaClick", { location: "teamwear_quote" }); presetForm({ productionType: "teamwear", cart }); goToForm(); }}>
          {cart.length ? "선택 품목으로 견적 신청" : "단체복 견적 문의"}
        </button>
      </div>
    </div>
  );
}
