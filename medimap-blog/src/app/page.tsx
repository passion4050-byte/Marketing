import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { ArticleCard } from "@/components/ArticleCard";
import { JsonLd } from "@/components/JsonLd";
import { organizationLd, websiteLd } from "@/lib/schema";
import { getAllPosts } from "@/lib/posts";
import { getAllPartnerPostMetas, type PartnerPostMeta } from "@/lib/partners";
import { kakaoTrackHrefSelf } from "@/lib/ctaLink";
import { koAlternates } from "@/lib/hreflang";

// Round 111 v3 (2026-07-02) — Editorial home. Off-white magazine cover style.
export const revalidate = 60;

/*
 * Round 199 (2026-09-11) — 국내 홈이 해외 4개 로케일을 되받는다.
 *   해외 홈들은 예전부터 `ko: "/"` 를 선언했지만 국내 홈은 루트 레이아웃의
 *   `alternates: { canonical: "/" }` 만 상속해 짝이 성립한 적이 없었다.
 *   페이지 alternates 는 레이아웃 것을 병합이 아니라 대체하므로, RSS types 를
 *   여기서 다시 실어 준다 (Round 118-B 네이버 서치어드바이저 autodiscovery 유지).
 */
export const metadata: Metadata = {
  alternates: koAlternates("/", { "application/rss+xml": "/rss.xml" }),
};

const CATEGORY_OVERLINE: Record<string, string> = {
  content_marketing: "Content Marketing",
  ai_trend: "AI & Search",
  hospital_marketing: "Hospital Marketing",
};

export default async function HomePage() {
  // Round 184 — 홈은 파트너 글의 개수와 커버 이미지만 쓴다. 본문 7.4MB 불필요.
  // Round 203 — 빌드 프리렌더가 파트너 메타 쿼리(빌드→DB 커넥션) 실패로 홈을
  //   통째로 깨뜨리지 않게 한다. `/all`·`/blog/[slug]` 와 동일 정책. 홈은
  //   revalidate=60 이라 빈 목록이어도 런타임에서 60초 내 자동 복구된다.
  const [blogPosts, partnerPosts] = await Promise.all([
    getAllPosts(),
    getAllPartnerPostMetas().catch((): PartnerPostMeta[] => []),
  ]);
  const featured = blogPosts.find((p) => p.featured) ?? blogPosts[0];
  // Round 145c (감사 #13) — 홈 최신 목록 주제 중복 제거: 같은 주제(제목 앞 12자) 글이
  //   같은 날 여러 편 발행돼 나란히 노출되면 자동생성 티가 남 → distinct topic 만.
  const seenTopic = new Set<string>([(featured?.title ?? "").slice(0, 12)]);
  const secondary = blogPosts
    .filter((p) => p.slug !== featured?.slug)
    .filter((p) => {
      const key = (p.title ?? "").slice(0, 12);
      if (seenTopic.has(key)) return false;
      seenTopic.add(key);
      return true;
    })
    .slice(0, 9); // Round 152 — 무신사 밀도: 홈 Latest 3→9장 (이미지가 활력 담당)
  const totalPosts = blogPosts.length + partnerPosts.length;
  const today = new Date();

  return (
    <>
      <JsonLd data={organizationLd()} />
      <JsonLd data={websiteLd()} />

      <main className="bg-[#FAFAF7] text-stone-900">
        {/* === Masthead === */}
        <section className="border-b border-stone-200/70">
          <div className="mx-auto w-full max-w-[1280px] px-6 pt-8 pb-12 md:pt-20 md:pb-16 lg:px-10">
            {/* Meta bar */}
            <div className="flex items-baseline justify-between border-b border-stone-300 pb-4 text-[10px] font-semibold uppercase tracking-[0.32em] text-stone-500">
              <div className="flex items-center gap-3">
                <span className="inline-block h-px w-6 bg-stone-400" />
                <span>WECIRCLE Insights · Issue {today.getFullYear() - 2000}</span>
              </div>
              <time dateTime={today.toISOString()} className="hidden tabular-nums md:inline">
                {today.toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" })}
              </time>
            </div>

            {/* Hero grid */}
            <div className="mt-8 grid gap-10 md:mt-12 md:gap-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
              {/* Left — big statement */}
              <div>
                {/* R210 — 첫 화면에서 "무엇을 하는 곳인지" 가 바로 보이게. 추상 카피는 착지 10초 이탈 57% */}
                <h1 className="break-keep text-[34px] font-black leading-[1.15] tracking-[-0.025em] text-stone-950 md:text-[54px] xl:text-[62px]">
                  AI 검색에 인용되는
                  <br />
                  병원 콘텐츠를 만듭니다.
                  <br />
                  <span className="font-serif italic font-normal text-stone-500">의료법 검수까지 함께.</span>
                </h1>
                <p className="mt-6 max-w-xl break-keep text-[15px] leading-[1.75] text-stone-600 md:mt-8">
                  ChatGPT·Gemini·네이버에서 병원이 언급되도록 글을 기획·발행하고, 의료광고법(56조) 기준으로 검수합니다.
                </p>

                {/* R211 — 어버브더폴드 신뢰 지표(실측만). 전환 전 "왜 믿나" 마찰 감소. */}
                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[13px] text-stone-600 md:mt-7">
                  <span className="inline-flex items-baseline gap-1.5">
                    <b className="font-serif text-xl font-normal tabular-nums text-stone-900">7</b> 개 진료과 파트너
                  </span>
                  <span className="hidden h-3 w-px bg-stone-300 sm:inline-block" aria-hidden />
                  <span className="inline-flex items-baseline gap-1.5">
                    <b className="font-serif text-xl font-normal tabular-nums text-stone-900">{totalPosts}</b> 편 발행
                  </span>
                  <span className="hidden h-3 w-px bg-stone-300 sm:inline-block" aria-hidden />
                  <span>AI 인용 빈도 주간 리포트</span>
                </div>

                {/* Editorial CTA row */}
                <div className="mt-8 flex flex-wrap items-center gap-4 md:mt-10">
                  <a
                    href={kakaoTrackHrefSelf()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-3 border border-stone-900 bg-stone-900 px-6 py-4 text-white transition hover:bg-stone-800 active:scale-[0.98]"
                  >
                    <span className="text-sm font-bold tracking-tight">카카오톡 무료 상담</span>
                    <ArrowUpRight size={16} strokeWidth={2} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </a>
                  <Link
                    href="/with-partners"
                    className="group inline-flex items-center gap-3 border border-stone-900 px-6 py-4 text-stone-900 transition hover:bg-stone-100"
                  >
                    <span className="text-sm font-bold tracking-tight">파트너 콘텐츠 보기</span>
                    <ArrowUpRight size={16} strokeWidth={2} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                  <Link
                    href="/blog"
                    className="group inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-stone-900 hover:text-stone-600"
                  >
                    Read the Insights
                    <ArrowUpRight size={14} strokeWidth={2} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>

              {/* Right — Featured cover */}
              {featured ? (
                <Link href={`/blog/${featured.slug}`} className="group block">
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-stone-200">
                    {featured.cover_image_url ? (
                      <Image
                        src={featured.cover_image_url}
                        alt={featured.cover_image_alt ?? featured.title}
                        fill
                        priority
                        sizes="(max-width: 1024px) 100vw, 40vw"
                        className="object-cover transition duration-[900ms] ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200 text-stone-400">
                        <span className="font-serif text-lg italic text-stone-300">WECIRCLE</span>
                      </div>
                    )}
                    {/* Featured badge */}
                    <div className="absolute left-4 top-4 bg-stone-900 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.28em] text-white">
                      Cover Story
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.24em] text-stone-500">
                    {featured.blogCategory ? CATEGORY_OVERLINE[featured.blogCategory] ?? featured.blogCategory : "Insights"}
                    <span className="text-stone-300">·</span>
                    <span className="tabular-nums">{featured.readingMinutes} min</span>
                  </div>
                  <h2 className="mt-2 text-[22px] font-bold leading-snug tracking-tight text-stone-950 transition group-hover:text-stone-600 md:text-[24px]">
                    {featured.title}
                  </h2>
                </Link>
              ) : null}
            </div>
          </div>
        </section>

        {/* === Value proposition — Editorial numbered index === */}
        <section className="border-b border-stone-200/70">
          <div className="mx-auto w-full max-w-[1280px] px-6 py-20 md:py-24 lg:px-10">
            <div className="mb-12 flex items-baseline justify-between border-b border-stone-300 pb-4">
              <h2 className="text-xs font-bold uppercase tracking-[0.35em] text-stone-700">Why WECIRCLE</h2>
              <span className="text-xs text-stone-500">Three pillars</span>
            </div>

            <ol className="divide-y divide-stone-200/70">
              <PillarRow
                num="01"
                overline="AI Citation"
                title="AI 검색이 인용할 수 있게"
                body="Perplexity · ChatGPT · Gemini · Claude 가 실제로 인용할 수 있도록 Schema.org 구조화, FAQ, HowTo 로 발행합니다. 인용 횟수를 목표로 설계합니다."
              />
              <PillarRow
                num="02"
                overline="Medical Compliance"
                title="의료법을 통과한 문장만"
                body="9개 의료광고 룰을 자동 린트하고 전문의가 검수합니다. 환자가 안심하고 읽을 수 있는 콘텐츠, 병원이 안심하고 걸어둘 수 있는 콘텐츠."
              />
              <PillarRow
                num="03"
                overline="Live Measurement"
                title="발행 이후를 측정합니다"
                body="발행 URL 의 AI 인용 빈도, 페이지뷰, 클릭 전환율을 한 화면에서 확인합니다. 데이터로 다음 콘텐츠를 결정합니다."
              />
            </ol>
          </div>
        </section>

        {/* === Latest insights === */}
        {secondary.length > 0 && (
          <section className="border-b border-stone-200/70">
            <div className="mx-auto w-full max-w-[1280px] px-6 py-20 md:py-24 lg:px-10">
              <div className="mb-12 flex items-baseline justify-between border-b border-stone-300 pb-4">
                <h2 className="text-xs font-bold uppercase tracking-[0.35em] text-stone-700">Latest Reads</h2>
                <Link
                  href="/blog"
                  className="group inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-stone-900 hover:text-stone-600"
                >
                  Full archive
                  <ArrowUpRight size={13} strokeWidth={2} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </div>

              <div className="grid gap-12 md:grid-cols-3 md:gap-10">
                {secondary.map((post) => (
                  <ArticleCard key={post.slug} post={post} variant="default" />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* === Partner directory teaser === */}
        <section className="border-b border-stone-200/70">
          <div className="mx-auto w-full max-w-[1280px] px-6 py-20 md:py-24 lg:px-10">
            <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end">
              <div>
                <div className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.32em] text-stone-500">
                  <span className="inline-block h-px w-6 bg-stone-400" />
                  Partner Network
                </div>
                <h2 className="mt-6 text-[36px] font-black leading-[1.1] tracking-[-0.02em] text-stone-950 md:text-[48px]">
                  같이 걷는 <br />
                  <span className="font-serif italic font-normal text-stone-500">병원들.</span>
                </h2>
                <p className="mt-6 max-w-md text-[15px] leading-[1.75] text-stone-600">
                  안과·피부과·성형외과·치과·내과·모발이식·한방 7개 진료과에서 함께하는 파트너 병원의 검증된 콘텐츠.
                </p>
                <Link
                  href="/with-partners"
                  className="mt-8 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-stone-900 hover:text-stone-600"
                >
                  Browse the directory
                  <ArrowUpRight size={13} strokeWidth={2} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </div>

              {/* Right — stat gallery */}
              <dl className="grid grid-cols-3 gap-6 border-t border-stone-300 pt-8">
                <StatCell overline="Categories" value="07" caption="진료과" />
                <StatCell overline="Published" value={totalPosts.toLocaleString()} caption="누적 콘텐츠" />
                <StatCell overline="Compliance" value="9개 룰" caption="자체 광고 린트 적용" />
              </dl>
            </div>

            {/* Round 152 — 무신사 밀도: 파트너 최신 커버 4장 비주얼 스트립.
                무채색 크롬 위에서 사진이 색·활력 담당. 모션은 hover scale 만. */}
            {partnerPosts.filter((p) => p.cover_image_url).length >= 4 && (
              <div className="mt-14 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                {partnerPosts
                  .filter((p) => p.cover_image_url)
                  .slice(0, 4)
                  .map((p) => (
                    <Link
                      key={`${p.partner_slug}-${p.slug}`}
                      href={`/with-partners/${p.partner_category}/${p.partner_slug}/${p.slug}`}
                      className="group relative block aspect-[4/5] overflow-hidden bg-stone-200"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.cover_image_url as string}
                        alt={p.cover_image_alt ?? p.title}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.03]"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-stone-950/70 to-transparent p-3 pt-8">
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-stone-200">
                          {p.tenant_name}
                        </span>
                        <span className="mt-1 line-clamp-2 block text-[13px] font-bold leading-snug text-white">
                          {p.title}
                        </span>
                      </span>
                    </Link>
                  ))}
              </div>
            )}
          </div>
        </section>

        {/* === Contact CTA === */}
        <section>
          <div className="mx-auto w-full max-w-[1280px] px-6 py-20 md:py-28 lg:px-10">
            <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center">
              <div>
                <div className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.32em] text-stone-500">
                  <span className="inline-block h-px w-6 bg-stone-400" />
                  Get in touch
                </div>
                <h2 className="mt-5 font-serif text-3xl italic leading-tight text-stone-900 md:text-[40px]">
                  &ldquo;병원의 이야기를,
                  <br />
                  AI 가 인용하는 자산으로.&rdquo;
                </h2>
                <p className="mt-6 max-w-md text-[15px] leading-[1.75] text-stone-600">
                  콘텐츠 편집·의료법 검수·측정까지, 위서클이 한 파이프라인에서 진행합니다. 파트너십 문의는 카카오톡 상담이 가장 빠릅니다.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                <a
                  href={kakaoTrackHrefSelf()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center justify-between gap-4 border border-stone-900 bg-stone-900 px-6 py-5 text-white transition hover:bg-stone-800"
                >
                  <span className="text-sm font-bold tracking-tight">카카오톡 상담 시작</span>
                  <ArrowUpRight size={16} strokeWidth={2} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
                <Link
                  href="/contact"
                  className="group inline-flex items-center justify-between gap-4 border border-stone-300 bg-white px-6 py-5 text-stone-900 transition hover:border-stone-900"
                >
                  <span className="text-sm font-bold tracking-tight">서면 제휴 문의</span>
                  <ArrowUpRight size={16} strokeWidth={2} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

function PillarRow({
  num,
  overline,
  title,
  body,
}: {
  num: string;
  overline: string;
  title: string;
  body: string;
}) {
  return (
    <li>
      <div className="grid grid-cols-[56px_1fr] items-start gap-6 py-10 md:grid-cols-[88px_minmax(0,3fr)_minmax(0,5fr)] md:gap-10">
        <span className="font-serif text-4xl font-light tabular-nums leading-none text-stone-400 md:text-5xl">
          {num}
        </span>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.28em] text-stone-500">
            {overline}
          </div>
          <h3 className="mt-2 text-2xl font-bold tracking-tight text-stone-950 md:text-[28px]">
            {title}
          </h3>
        </div>
        <p className="col-start-2 max-w-lg text-[15px] leading-[1.75] text-stone-600 md:col-start-3 md:mt-0">
          {body}
        </p>
      </div>
    </li>
  );
}

function StatCell({ overline, value, caption }: { overline: string; value: string; caption: string }) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-[0.25em] text-stone-500">
        {overline}
      </dt>
      <dd className="mt-2 text-3xl font-black tabular-nums text-stone-950 md:text-[42px]">
        {value}
      </dd>
      <div className="mt-1 text-[11px] text-stone-500">{caption}</div>
    </div>
  );
}
