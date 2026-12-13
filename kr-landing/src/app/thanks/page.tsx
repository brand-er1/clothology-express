import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ThanksGuard } from "@/components/ThanksGuard";
import { KakaoButton, TelLink } from "@/components/Cta";
import { siteConfig, kakaoEnabled } from "@/lib/config";

export const metadata: Metadata = { title: "상담 신청이 접수되었습니다 | 브랜더 BRAND-ER", robots: { index: false, follow: false } };

export default function Thanks() {
  const kakao = kakaoEnabled();
  return (
    <main className="min-h-screen bg-ivory">
      <header className="border-b border-line bg-paper">
        <div className="wrap flex h-[60px] items-center gap-2.5">
          <Link href="/" className="flex items-center gap-2.5"><Image src="/img/logo.png" alt="" width={22} height={26} /><span className="font-en text-[17px] font-bold">BRAND-ER</span></Link>
        </div>
      </header>
      <div className="wrap max-w-[760px] py-16 md:py-24">
        <ThanksGuard>
          <p className="label">Thank you</p>
          <h1 className="mt-4 text-[26px] font-bold leading-[1.5] md:text-[34px]">상담 신청이<br className="md:hidden" /> 접수되었습니다.</h1>
          <p className="lead mt-6">남겨 주신 내용을 확인한 뒤 담당자가 연락드리겠습니다.</p>

          {kakao || siteConfig.tel ? (
            <section className="mt-12 border border-ink bg-white p-6 md:p-10" aria-labelledby="more-h">
              <h2 id="more-h" className="text-[18px] font-bold">더 빠르게 상담하고 싶다면</h2>
              <p className="mt-3 text-[14px] leading-[1.9] text-sub">디자인 이미지나 참고 사진이 더 있다면 카카오톡으로 보내 주세요. 메시지에 신청서에 적은 이름을 함께 남겨 주시면 바로 확인할 수 있습니다.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <KakaoButton location="thanks" className="btn-kakao w-full sm:flex-1">카카오톡으로 상담하기</KakaoButton>
                <TelLink location="thanks" className="btn-outline w-full sm:flex-1">전화 {siteConfig.tel}</TelLink>
              </div>
            </section>
          ) : null}

          <ul className="mt-12 grid gap-3 border-t border-line pt-6 text-[13px] leading-relaxed text-sub">
            <li>· 연락은 남겨 주신 전화번호(또는 이메일·카카오톡)로 드립니다.</li>
            {siteConfig.tel && <li>· 브랜더 상담 번호({siteConfig.tel})로 연락드릴 수 있으니 받아 주세요.</li>}
          </ul>
          <Link href="/" className="btn-outline mt-10">첫 화면으로 돌아가기</Link>
        </ThanksGuard>
      </div>
    </main>
  );
}
