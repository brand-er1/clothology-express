const P: Record<string, string> = {
  fabric: "M10 30a8 8 0 1 0 0-16h26a8 8 0 0 1 0 16Zm0-8a2 2 0 1 0 0 .1M10 30h26",
  qty: "M24 8 6 17l18 9 18-9Zm-18 17 18 9 18-9M6 33l18 9 18-9",
  sew: "M8 38h32M12 38V18a6 6 0 0 1 6-6h18a4 4 0 0 1 4 4v8H22v14M30 24v6m-3 0h6M36 12V8",
  design: "M18 8h12l3 4 9 5-4 9-4-2v16H14V24l-4 2-4-9 9-5Zm6 4v28",
  zip: "M20 6h8v8h-8Zm4 8v6m-3 0h6l-1 22h-4ZM21 26h6m-6 5h6",
  print: "M17 8l-9 5 4 8 4-2v19h16V19l4 2 4-8-9-5a5 5 0 0 1-14 0Zm1 20h12",
  factory: "M6 40V22l9 5v-5l9 5v-5l9 5V8h6v32Zm8-6h4m6 0h4m6 0h3"
};
export function FactorIcon({ k }: { k: string }) {
  return (<svg viewBox="0 0 48 48" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={P[k]} /></svg>);
}
