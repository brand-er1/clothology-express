"use client";
import { goToForm, presetForm } from "./Cta";
import { track } from "@/lib/tracking";

// 画像は使わず、カテゴリーごとのテキストで表示する(全カテゴリー対応)
const GROUPS: { en: string; t: string; items: string[] }[] = [
  { en: "TOPS", t: "トップス", items: ["Tシャツ", "ロングTシャツ", "スウェット", "パーカー", "ジップパーカー", "シャツ", "ニット"] },
  { en: "BOTTOMS", t: "ボトムス", items: ["パンツ", "スカート"] },
  { en: "OUTER", t: "アウター", items: ["ジャケット", "コート"] },
  { en: "UNIFORM", t: "ユニフォーム・チームウェア", items: ["ユニフォーム"] }
];

export function ItemGrid() {
  const pick = (item: string) => { track("SelectItem", { item, location: "item_grid" }); presetForm({ item }); goToForm(); };
  return (
    <div className="mt-12 border-t border-ink">
      {GROUPS.map((g) => (
        <div key={g.en} className="grid gap-4 border-b border-line py-6 md:grid-cols-[220px_1fr] md:items-center md:gap-8">
          <p><span className="block font-en text-[11px] tracking-[0.2em] text-burgundy">{g.en}</span><span className="mt-1 block text-[17px] font-bold">{g.t}</span></p>
          <ul className="flex flex-wrap gap-2">
            {g.items.map((it) => (
              <li key={it}>
                <button type="button" data-item={it} onClick={() => pick(it)}
                  className="inline-flex min-h-[44px] items-center gap-2 border border-[#cfc7bc] bg-white px-4 text-[14px] font-bold transition-colors hover:border-ink">
                  {it}<span className="text-[12px] text-burgundy" aria-hidden>→</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="mt-8 text-[15px] font-bold leading-relaxed">上記以外のアイテムも、アパレルの全カテゴリーで制作のご相談を承ります。</p>
    </div>
  );
}
