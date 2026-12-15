import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/lib/config";
import { PRIVACY_VERSION } from "@/lib/inquiry";
import { ConsentSettingsLink } from "@/components/ConsentBanner";

export const metadata: Metadata = {
  title: "プライバシーポリシー｜BRAND-ER（ブランダー）",
  description: "BRAND-ER（ブランダー）日本向けサイトにおける個人情報の取り扱い、外国にある第三者への提供（大韓民国）、Cookie等の利用についてご案内します。",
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
      <article className="wrap max-w-[820px] py-14 text-[14px] leading-[2] text-[#3a3335] md:py-20">
        <p className="label">Privacy Policy</p>
        <h1 className="mt-4 text-[26px] font-bold text-ink md:text-[32px]">プライバシーポリシー</h1>
        <p className="mt-6">{c.name}（以下「当社」）は、日本のお客様向けサイト（以下「本サイト」）において取得する個人情報を、日本の個人情報の保護に関する法律（以下「個人情報保護法」）その他の関係法令および当社所在国である大韓民国の個人情報保護法に従い、以下のとおり取り扱います。</p>

        <H>1. 事業者情報</H>
        <dl className="mt-4 grid grid-cols-[8em_1fr] gap-y-1">
          <dt className="font-bold">事業者名</dt><dd>{c.name}</dd>
          <dt className="font-bold">代表者</dt><dd>{c.representative}</dd>
          <dt className="font-bold">所在地</dt><dd>{c.address}</dd>
          <dt className="font-bold">登録番号</dt><dd>{c.bizNo}</dd>
          <dt className="font-bold">お問い合わせ</dt><dd>{c.privacyContact}</dd>
        </dl>

        <H>2. 取得する個人情報</H>
        <p className="mt-4">お問い合わせフォームから、次の情報を取得します。</p>
        <ul className="mt-2 list-disc pl-6">
          <li>お名前、ブランド名・会社名、メールアドレス、電話番号、LINE ID、Instagramアカウント</li>
          <li>制作方法、制作したいアイテム、希望数量、ご予算、希望納期、ご要望、添付画像</li>
          <li>送信日時、閲覧元の情報（広告の参照元・キャンペーン情報（UTMパラメータ）、広告クリックID、参照元URL）、ブラウザの種類、IPアドレスから生成した識別用の値（ハッシュ値。IPアドレスそのものは保存しません）</li>
        </ul>

        <H>3. 利用目的</H>
        <ul className="mt-4 list-disc pl-6">
          <li>お問い合わせへの回答、制作のご相談、お見積もりの作成およびご連絡</li>
          <li>ご契約後の制作・品質管理・発送等の業務の遂行</li>
          <li>迷惑行為・不正送信の防止</li>
          <li>広告の効果測定、サービスおよび本サイトの改善（Cookie設定で計測を停止された場合を除きます）</li>
        </ul>

        <H id="overseas">4. 外国にある第三者への提供（大韓民国）</H>
        <p className="mt-4">当社は大韓民国に所在する事業者です。お問い合わせフォームに入力された個人情報は、当社（大韓民国）が取得・管理し、ご相談・お見積もり・制作のために大韓民国内で取り扱います。また、ご契約後の制作にあたり、必要な範囲で大韓民国内の生地・縫製・加工の協力事業者に提供することがあります（提供する場合は、制作に必要な範囲に限ります）。</p>
        <ul className="mt-4 list-disc pl-6">
          <li><span className="font-bold">移転先の国：</span>大韓民国</li>
          <li><span className="font-bold">当該国の個人情報保護制度：</span>大韓民国には、個人情報の保護に関する包括的な法律として「個人情報保護法」があり、独立した監督機関として個人情報保護委員会が設置されています。同国の制度の詳細は、日本の個人情報保護委員会がウェブサイトで公表している情報をご参照ください。</li>
          <li><span className="font-bold">当社が講じる措置：</span>本ポリシーに従い、アクセス権限の管理、通信の暗号化、管理者認証などの安全管理措置を講じます。</li>
        </ul>
        <p className="mt-4">フォームの送信前に、上記の外国への提供についてご同意いただいております。</p>

        <H>5. 取り扱いの委託（クラウドサービス等）</H>
        <p className="mt-4">当社は、本サイトの運営に必要な範囲で、次の事業者のサービスを利用し、個人情報の取り扱いを委託することがあります。これらの事業者は日本国外（主に米国）にサーバーを置く場合があります。</p>
        <ul className="mt-2 list-disc pl-6">
          <li>Vercel Inc.（米国）：本サイトのホスティング</li>
          <li>Supabase, Inc.（米国）：お問い合わせ内容・添付画像の保存（データベース・ストレージ）</li>
          <li>お問い合わせ通知のためのメール・メッセージ送信サービス（利用する場合。通知には、お名前・連絡先などの詳細は含めません）</li>
        </ul>

        <H id="cookie">6. Cookie等の利用と広告計測</H>
        <p className="mt-4">本サイトでは、次のツールを利用してCookie等により閲覧・操作の情報を取得し、広告の効果測定やサイト改善に利用します。Cookie設定で「必要なもののみ」を選択すると、以後これらのツールによる計測を停止します。計測を停止した場合でも、お問い合わせなど本サイトの機能はご利用いただけます。</p>
        <ul className="mt-2 list-disc pl-6">
          <li>Meta Pixel／コンバージョンAPI（Meta Platforms, Inc.、米国 等）：広告の効果測定。お問い合わせ送信時には、メールアドレス・電話番号を不可逆の形式（ハッシュ化）に変換したうえで送信することがあります。</li>
          <li>Google アナリティクス 4（Google LLC、米国）：アクセス解析</li>
        </ul>
        <p className="mt-4">計測の停止・再開は、いつでも変更できます：<ConsentSettingsLink /></p>
        <p className="mt-2">各社による情報の取り扱いは、Meta社・Google社のプライバシーポリシーをご確認ください。</p>

        <H>7. 第三者提供</H>
        <p className="mt-4">当社は、前記4〜6の場合および法令に基づく場合を除き、ご本人の同意なく個人情報を第三者に提供しません。</p>

        <H>8. 保存期間</H>
        <p className="mt-4">お問い合わせ内容は、ご相談・取引の対応に必要な期間保存し、不要となった後は、法令上の保存義務がある場合を除き、適切な方法で削除します。</p>

        <H>9. 安全管理措置</H>
        <p className="mt-4">お問い合わせデータは管理者として認証された当社の担当者のみが閲覧でき、添付画像は非公開の保存領域に保管します。通信はTLSで暗号化しています。</p>

        <H>10. 開示・訂正・利用停止等のご請求</H>
        <p className="mt-4">ご本人からの、保有個人データの利用目的の通知、開示、訂正・追加・削除、利用停止・消去、第三者提供の停止、第三者提供記録の開示のご請求、ならびに外国にある第三者への提供に関する情報提供のご請求には、ご本人であることを確認のうえ、法令に従って対応します。下記の窓口までご連絡ください。</p>

        <H>11. お問い合わせ窓口</H>
        <p className="mt-4">{c.name} 個人情報お問い合わせ窓口<br />メール：{c.privacyContact}</p>

        <H>12. 改定</H>
        <p className="mt-4">本ポリシーは、法令の改正等に応じて改定することがあります。改定後の内容は本ページに掲載した時点から適用します。</p>
        <p className="mt-10 text-right">制定日：{y}年{m}月{d}日</p>
        <Link href="/" className="btn-outline mt-10">トップページへ戻る</Link>
      </article>
    </main>
  );
}
