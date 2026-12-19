// 상담 유형별 추가 질문. 답은 [질문, 답] 목록(details)으로 서버에 보내고, 서버가 문의 내용 앞에 붙여 저장한다.
export type Question = { key: string; label: string; kind: "radio" | "check" | "text"; options?: string[]; placeholder?: string };

export const TYPE_QUESTIONS: Record<string, Question[]> = {
  launch: [
    { key: "stage", label: "진행 단계", kind: "radio", options: ["아이디어 단계", "디자인 있음", "샘플 있음"] },
    { key: "channel", label: "판매 예정 채널", kind: "check", options: ["자사몰", "스마트스토어", "패션 플랫폼 입점", "오프라인", "미정"] }
  ],
  reorder: [
    { key: "request", label: "요청 내용", kind: "radio", options: ["신상품 생산", "기존 상품 리오더", "생산처 변경"] },
    { key: "assets", label: "보유 자료", kind: "check", options: ["작업지시서", "패턴", "샘플", "기존 제품"] }
  ],
  enterprise: [
    { key: "volume", label: "연간 예상 생산량", kind: "radio", options: ["5,000장 미만", "5,000~20,000장", "20,000장 이상"] },
    { key: "mode", label: "희망 생산 방식", kind: "radio", options: ["국내 생산", "해외 생산", "검토 필요"] },
    { key: "contract", label: "계약 형태", kind: "radio", options: ["단건 생산", "시즌 계약", "지속 공급 계약"] },
    { key: "dept", label: "담당 부서·직함", kind: "text", placeholder: "예: 상품기획팀 MD" }
  ],
  teamwear: [
    { key: "group", label: "단체 유형", kind: "radio", options: ["기업", "대학교·학과", "동아리", "스포츠팀·러닝크루", "교회·행사", "매장·직원"] },
    { key: "method", label: "적용 방식", kind: "radio", options: ["나염", "자수", "DTF 전사", "추천 요청"] },
    { key: "sizes", label: "사이즈 구성", kind: "text", placeholder: "예: M 10 / L 15 / XL 5" }
  ],
  sample: [
    { key: "need", label: "요청 내용", kind: "check", options: ["패턴 제작", "패턴 수정", "샘플 제작", "그레이딩"] },
    { key: "styles", label: "스타일 수", kind: "radio", options: ["1개", "2~5개", "6개 이상"] },
    { key: "after", label: "샘플 이후 계획", kind: "radio", options: ["본생산 예정", "검토 중", "샘플만 필요"] }
  ],
  etc: []
};

/** 상담 유형별 회사명 칸 이름과 필수 여부 */
export const COMPANY_FIELD: Record<string, { label: string; required?: boolean }> = {
  launch: { label: "브랜드명(예정)" }, reorder: { label: "브랜드명" }, enterprise: { label: "회사명", required: true },
  teamwear: { label: "단체명" }, sample: { label: "브랜드·회사명" }, etc: { label: "소속" }
};

/** 단체복 견적 바구니 한 줄 */
export type CartLine = { item: string; color: string; size: string; qty: number };
export const cartText = (c: CartLine[]) => c.map((l) => `${l.item}(${l.color}, ${l.size}) ${l.qty}장`).join(" / ");
