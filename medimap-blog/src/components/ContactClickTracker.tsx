"use client";

import { useEffect } from "react";
import { trackContactClick, type ContactChannel } from "@/lib/analytics";

/**
 * R210 — 메신저 링크 클릭을 GA4 `contact_click(channel)` 으로 보낸다.
 *
 * 메신저 링크가 서버 컴포넌트·발행 HTML 본문 등 여러 곳에 흩어져 있어
 * 링크마다 onClick 을 다는 대신 document 단위 위임 리스너 하나로 잡는다.
 * 본문 HTML(dangerouslySetInnerHTML)의 CTA 도 같이 잡힌다.
 */
function channelOf(href: string): ContactChannel | null {
  if (/\/\/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)(\/|$)/i.test(href)) return "whatsapp";
  if (/\/\/(line\.me|lin\.ee|page\.line\.me)(\/|$)/i.test(href)) return "line";
  if (/\/\/(open\.kakao\.com|pf\.kakao\.com)(\/|$)/i.test(href)) return "kakao";
  // 카카오 추적 단축링크 /r/k-{partner} · /r/p{contentId} (302 → 카카오, lib/ctaLink.ts)
  if (/^\/r\/(k-|p\d)/i.test(href)) return "kakao";
  return null;
}

export function ContactClickTracker() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const channel = channelOf(a.getAttribute("href") ?? "");
      if (channel) trackContactClick(channel, a.href);
    };
    // capture 단계 — 자식 onClick 의 stopPropagation 에도 잡힌다
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
