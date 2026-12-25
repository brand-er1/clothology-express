import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/lib/config";
import { PRIVACY_VERSION } from "@/lib/inquiry";
import { ConsentSettingsLink } from "@/components/ConsentBanner";

export const metadata: Metadata = {
  title: "개인정보처리방침 | 브랜더 BRAND-ER",
  description: "브랜더 BRAND-ER 제작 상담 페이지의 개인정보 수집·이용, 처리 위탁, 쿠키 사용 안내입니다.",
  alternates: { canonical: "/privacy" }
};

const H = ({ id, children }: { id?: string; children: React.ReactNode }) => <h2 id={id} className="mt-12 scroll-mt-20 border-t border-ink pt-6 text-[18px] font-bold">{children}</h2>;

export default function Privacy() {
  const c = siteConfig.company;
  const [y, m, d] = PRIVACY_VERSION.split("-").map(Number);
  return (
    <main className="bg-paper">
      <header className="border-b border-line">
        <div className="wrap flex h-[60px] items-center"><Link href="/" className="flex items-center gap-2.5"><Image src="/img/logo.png" alt="" width={22} height={26} /><span className="font-en text-[17px] font-bold">BRAND-ER</span></Link></div>
      </header>
      <article className="wrap max-w-[820px] py-14 text-[15px] leading-[1.9] text-[#3a3335] md:py-20">
        <p className="label">Privacy Policy</p>
        <h1 className="mt-4 text-[26px] font-bold text-ink md:text-[32px]">개인정보처리방침</h1>
        <p className="mt-6">{c.name}(이하 「회사」)는 이 제작 상담 페이지(이하 「사이트」)에서 받는 개인정보를 「개인정보 보호법」 등 관계 법령에 따라 아래와 같이 처리합니다. 브랜더 공식 홈페이지 회원 서비스의 개인정보 처리는 <a href={`${siteConfig.brand.mainSite}/member/privacy.html`} className="underline underline-offset-4" target="_blank" rel="noopener">공식 홈페이지 개인정보처리방침</a>을 따릅니다.</p>

        <H>1. 수집 항목</H>
        <ul className="mt-4 list-disc pl-6">
          <li><b>필수</b>: 고객명 또는 브랜드명, 연락처</li>
          <li><b>선택</b>: 이메일, 브랜드·회사명, 카카오톡 ID, 인스타그램 계정, 제작 방식, 제작 희망 품목, 예상 수량·예산, 희망 시기, 문의 내용, 첨부 이미지</li>
          <li><b>자동 수집</b>: 신청 일시, 유입 경로(광고·캠페인 정보(UTM), 광고 클릭 ID, 이전 페이지 주소), 브라우저 종류, IP 주소로 만든 식별값(해시값. IP 주소 자체는 저장하지 않습니다)</li>
        </ul>

        <H>2. 이용 목적</H>
        <ul className="mt-4 list-disc pl-6">
          <li>제작 상담, 견적 작성과 안내</li>
          <li>계약 후 제작·검수·납품 업무 수행</li>
          <li>스팸·부정 신청 방지</li>
          <li>광고 효과 측정과 서비스 개선(쿠키 설정에서 측정을 거부하신 경우는 제외)</li>
        </ul>

        <H>3. 보유 및 이용 기간</H>
        <p className="mt-4">상담 종료일로부터 1년 보관 후 파기합니다. 삭제를 요청하시면 지체 없이 파기합니다. 다만 계약이 이루어진 경우 「전자상거래 등에서의 소비자보호에 관한 법률」 등 관계 법령이 정한 기간 동안 보관할 수 있습니다.</p>

        <H>4. 동의를 거부할 권리</H>
        <p className="mt-4">개인정보 수집·이용에 동의하지 않으실 수 있습니다. 동의하지 않으면 온라인 상담 신청은 할 수 없으며, 카카오톡이나 전화로 상담받으실 수 있습니다.</p>

        <H>5. 처리 위탁</H>
        <p className="mt-4">회사는 사이트 운영에 필요한 범위에서 아래 업체에 개인정보 처리를 위탁합니다. 이 업체들은 해외(주로 미국)에 서버를 두고 있을 수 있습니다.</p>
        <ul className="mt-2 list-disc pl-6">
          <li>Vercel Inc.(미국): 사이트 호스팅</li>
          <li>Supabase, Inc.(미국): 상담 신청 내용·첨부 이미지 저장</li>
          <li>신청 알림을 위한 메일·메시지 발송 서비스(사용하는 경우. 알림에는 연락처 등 상세 정보를 넣지 않습니다)</li>
        </ul>

        <H id="cookie">6. 쿠키 사용과 광고 측정</H>
        <p className="mt-4">아래 도구로 쿠키 등을 사용해 방문·이용 정보를 수집하고, 광고 효과 측정과 사이트 개선에 활용합니다. 쿠키 설정에서 「필수만 허용」을 고르시면 그때부터 측정을 중단합니다. 측정을 거부하셔도 상담 신청 등 사이트 기능은 그대로 이용하실 수 있습니다.</p>
        <ul className="mt-2 list-disc pl-6">
          <li>Meta 픽셀·전환 API(Meta Platforms, Inc.): 광고 효과 측정. 상담 신청 시 연락처·이메일을 복원할 수 없는 형태(해시)로 바꾸어 보낼 수 있습니다.</li>
          <li>Google 애널리틱스 4(Google LLC): 방문 분석</li>
          <li>브랜더 자체 방문 분석: 동의한 브라우저의 임의 식별값, 방문 시각, 화면이 보이는 시간, 기기 유형 및 유입 경로 분류를 수집합니다. 이름·연락처·IP 원문은 수집하지 않으며 쿠키 설정에서 측정을 중지할 수 있습니다.</li>
        </ul>
        <p className="mt-4">측정 거부·재개는 언제든 바꿀 수 있습니다: <ConsentSettingsLink /></p>

        <H>7. 제3자 제공</H>
        <p className="mt-4">회사는 위 5·6의 경우와 법령에 따른 경우를 제외하고, 이용자 동의 없이 개인정보를 제3자에게 제공하지 않습니다.</p>

        <H>8. 파기 방법</H>
        <p className="mt-4">보유 기간이 지나거나 처리 목적을 달성한 개인정보는 복구할 수 없는 방법으로 지체 없이 삭제합니다.</p>

        <H>9. 안전성 확보 조치</H>
        <p className="mt-4">상담 신청 데이터는 관리자로 인증된 담당자만 볼 수 있고, 첨부 이미지는 비공개 저장소에 보관합니다. 모든 통신은 TLS로 암호화합니다.</p>

        <H>10. 이용자의 권리</H>
        <p className="mt-4">이용자는 언제든지 자신의 개인정보 열람, 정정, 삭제, 처리 정지를 요청할 수 있습니다. 아래 담당자에게 연락하시면 본인 확인 후 지체 없이 처리합니다.</p>

        <H>11. 개인정보 보호책임자</H>
        <dl className="mt-4 grid grid-cols-[7em_1fr] gap-y-1">
          <dt className="font-bold">상호</dt><dd>{c.name}</dd>
          <dt className="font-bold">책임자</dt><dd>대표 {c.representative}</dd>
          <dt className="font-bold">이메일</dt><dd>{c.privacyContact}</dd>
          {siteConfig.tel && <><dt className="font-bold">전화</dt><dd>{siteConfig.tel}</dd></>}
          <dt className="font-bold">주소</dt><dd>{c.address}</dd>
        </dl>

        <H>12. 변경</H>
        <p className="mt-4">이 방침은 법령 변경 등에 따라 바뀔 수 있으며, 바뀐 내용은 이 페이지에 게시한 때부터 적용합니다.</p>
        <p className="mt-10 text-right">시행일: {y}년 {m}월 {d}일</p>
        <Link href="/" className="btn-outline mt-10">첫 화면으로 돌아가기</Link>
      </article>
    </main>
  );
}
