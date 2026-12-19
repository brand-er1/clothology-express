// 의류 실루엣 일러스트 (사진 대신 쓰는 단순한 선화)
const PATHS: Record<string, string> = {
  tee: "M30 18 L44 10 Q50 16 56 10 L70 18 L84 32 L74 42 L68 36 L68 90 L32 90 L32 36 L26 42 L16 32 Z",
  sweat: "M30 16 L44 10 Q50 15 56 10 L70 16 L86 58 L76 62 L68 38 L68 88 L32 88 L32 38 L24 62 L14 58 Z",
  hood: "M36 18 Q38 4 50 4 Q62 4 64 18 L72 20 L86 60 L76 64 L68 40 L68 90 L32 90 L32 40 L24 64 L14 60 L28 20 Z",
  shirt: "M32 14 L44 10 L50 20 L56 10 L68 14 L86 56 L76 60 L68 36 L68 92 L32 92 L32 36 L24 60 L14 56 Z",
  pants: "M30 8 L70 8 L74 92 L56 92 L50 34 L44 92 L26 92 Z",
  skirt: "M34 10 L66 10 L82 88 L18 88 Z",
  dress: "M40 6 L46 6 Q50 12 54 6 L60 6 L62 30 L80 92 L20 92 L38 30 Z",
  knit: "M28 16 L42 10 Q50 18 58 10 L72 16 L86 60 L76 64 L68 38 L68 90 L32 90 L32 38 L24 64 L14 60 Z",
  jacket: "M30 14 L42 8 L50 30 L58 8 L70 14 L86 60 L76 64 L68 40 L68 90 L52 90 L50 34 L48 90 L32 90 L32 40 L24 64 L14 60 Z",
  coat: "M32 10 L44 6 L50 26 L56 6 L68 10 L84 66 L74 68 L68 40 L70 96 L30 96 L32 40 L26 68 L16 66 Z",
  padding: "M30 14 Q50 4 70 14 L86 60 L76 64 L68 40 L68 88 L32 88 L32 40 L24 64 L14 60 Z",
  sport: "M34 14 L44 10 Q50 14 56 10 L66 14 L74 30 L66 34 L66 54 L34 54 L34 34 L26 30 Z M36 58 L64 58 L66 92 L54 92 L50 70 L46 92 L34 92 Z",
  polo: "M30 18 L42 10 L50 22 L58 10 L70 18 L84 32 L74 42 L68 36 L68 90 L32 90 L32 36 L26 42 L16 32 Z",
  zip: "M36 18 Q38 4 50 4 Q62 4 64 18 L72 20 L86 60 L76 64 L68 40 L68 90 L32 90 L32 40 L24 64 L14 60 L28 20 Z",
  wind: "M34 12 Q50 2 66 12 L86 62 L76 66 L68 42 L68 90 L32 90 L32 42 L24 66 L14 62 Z"
};
const EXTRA: Record<string, string> = {
  padding: "M32 40 H68 M32 54 H68 M32 68 H68", zip: "M50 20 V90", shirt: "M50 22 V92", polo: "M50 22 V40", knit: "M32 84 H68"
};
export type GarmentKind = keyof typeof PATHS;

export function Garment({ kind, fill = "#f6f2ea", stroke = "#141112", className }: { kind: string; fill?: string; stroke?: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <path d={PATHS[kind] ?? PATHS.tee} fill={fill} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
      {EXTRA[kind] && <path d={EXTRA[kind]} stroke={stroke} strokeWidth={1.6} fill="none" />}
    </svg>
  );
}
