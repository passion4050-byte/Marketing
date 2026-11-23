/**
 * 이벤트 발사 헬퍼 — dataLayer.push() 기반 (GTM + gtag.js 양쪽 호환).
 *
 * GTM: dataLayer 를 직접 listen 하여 GA4 tag 로 forward
 * gtag.js: gtag('event', ...) 가 내부적으로 dataLayer.push() 함
 *
 * window 가 없거나 (SSR) dataLayer 가 init 안 됐으면 silent no-op.
 */

declare global {
  interface Window {
    gtag?: (
      command: "event" | "config" | "set" | "consent",
      action: string,
      params?: Record<string, unknown>,
    ) => void;
    dataLayer?: Record<string, unknown>[];
  }
}

export type GtagEventParams = Record<string, string | number | boolean | undefined>;

export function track(eventName: string, params: GtagEventParams = {}): void {
  if (typeof window === "undefined") return;
  // strip undefined values for cleanliness
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) clean[k] = v;
  }
  // 🔴 R210 — GTM 제거 후 `dataLayer.push({event})` 는 gtag.js 가 무시한다(GTM 전용 형식).
  //   그래서 cta_click 등 모든 커스텀 이벤트가 GA4 에 0건이었다. gtag('event') 로 보낸다.
  //   window.gtag 는 GoogleAnalytics.tsx 의 ga4-init 스크립트가 정의한다.
  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, clean);
  }
}

export type ContactChannel = "whatsapp" | "line" | "kakao";

/** 메신저(상담) 링크 클릭 — GA4 `contact_click`. */
export function trackContactClick(channel: ContactChannel, linkUrl: string): void {
  track("contact_click", {
    channel,
    link_url: linkUrl,
    page_path: typeof window !== "undefined" ? window.location.pathname : undefined,
  });
}

/** 문의 폼 제출 성공 — GA4 권장 이벤트 `generate_lead`. */
export function trackGenerateLead(formId: string): void {
  track("generate_lead", { form_id: formId });
}

export function trackCtaClick(
  channel: "kakao" | "naver_place" | "phone" | "medimap_main",
  source: string,
  campaign: string,
): void {
  track("cta_click", {
    event_category: "engagement",
    event_label: channel,
    cta_channel: channel,
    cta_source: source,
    cta_campaign: campaign,
  });
}

export function trackShortlinkRedirect(slug: string): void {
  track("shortlink_redirect", {
    event_category: "navigation",
    event_label: slug,
    shortlink_slug: slug,
  });
}
