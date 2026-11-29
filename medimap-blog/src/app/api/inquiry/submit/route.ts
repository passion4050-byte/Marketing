import { NextResponse } from "next/server";
import {
  isInquiryFormType,
  submitInquiry,
  type InquiryFormType,
} from "@/lib/inquiries";
import { hashIp } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SubmitBody {
  form_type?: unknown;
  org_name?: unknown;
  contact_name?: unknown;
  phone?: unknown;
  email?: unknown;
  message?: unknown;
}

const MAX_FIELD_LEN = 2000;
const MAX_MESSAGE_LEN = 4000;

function asStr(v: unknown, max: number): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.trim();
  if (!t) return undefined;
  return t.slice(0, max);
}

export async function POST(req: Request) {
  let body: SubmitBody;
  try {
    body = (await req.json()) as SubmitBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "invalid-json" },
      { status: 400 },
    );
  }

  const form_type = isInquiryFormType(body.form_type)
    ? (body.form_type as InquiryFormType)
    : undefined;
  const org_name = asStr(body.org_name, MAX_FIELD_LEN);
  const contact_name = asStr(body.contact_name, MAX_FIELD_LEN);
  const phone = asStr(body.phone, MAX_FIELD_LEN);
  const email = asStr(body.email, MAX_FIELD_LEN);
  const message = asStr(body.message, MAX_MESSAGE_LEN);

  if (!form_type || !org_name || !contact_name || !message) {
    return NextResponse.json(
      { ok: false, error: "missing-fields" },
      { status: 400 },
    );
  }

  // 익명화된 메타데이터 — IP 는 prefix-hash 로만 저장.
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const ip_hash = (await hashIp(ip)) ?? undefined;
  const user_agent =
    req.headers.get("user-agent")?.slice(0, MAX_FIELD_LEN) ?? undefined;
  const referer =
    req.headers.get("referer")?.slice(0, MAX_FIELD_LEN) ?? undefined;

  const result = await submitInquiry({
    form_type,
    org_name,
    contact_name,
    phone,
    email,
    message,
    ip_hash,
    user_agent,
    referer,
  });

  if (!result.ok) {
    // DB 미설정/연결 실패 시 명시적 503 — silent ok 폴백은 디버깅을 어렵게 함.
    if (result.error === "database-unconfigured") {
      return NextResponse.json(
        { ok: false, error: "database-unconfigured" },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { ok: false, error: "insert-failed" },
      { status: 500 },
    );
  }

  // WECIRCLE-CS 연동: wecircle.co.kr 유입 문의를 WECIRCLE-CS 인박스(intake)로도 보낸다.
  // best-effort — 실패해도 사용자 제출(위 admin 패널 저장)은 성공으로 응답한다.
  await forwardToWecircleCs({
    host: hostOf(referer),
    contact_name,
    org_name,
    phone,
    email,
    message,
    page: referer,
  });

  return NextResponse.json({ ok: true, id: result.id }, { status: 201 });
}

const WECIRCLE_CS_INTAKE_URL =
  process.env.WECIRCLE_CS_INTAKE_URL ||
  "https://ceedguihmrhmgfqbmute.supabase.co/functions/v1/intake";
const WECIRCLE_CS_CLINIC = process.env.WECIRCLE_CS_CLINIC || "wecircle";
const WECIRCLE_CS_ORIGIN =
  process.env.WECIRCLE_CS_ORIGIN || "https://wecircle.co.kr";

function hostOf(u: string | undefined): string | null {
  if (!u) return null;
  try {
    return new URL(u).host.toLowerCase();
  } catch {
    return null;
  }
}

async function forwardToWecircleCs(input: {
  host: string | null;
  contact_name: string;
  org_name: string;
  phone?: string;
  email?: string;
  message: string;
  page?: string;
}): Promise<void> {
  // wecircle.co.kr(및 www) 에서 온 문의만 연동 — 다른 파트너 사이트는 제외.
  if (!input.host || !/(^|\.)wecircle\.co\.kr$/.test(input.host)) return;
  if (!WECIRCLE_CS_INTAKE_URL) return;
  if (!input.email && !input.phone) return;

  const message = input.org_name
    ? `[${input.org_name}]\n${input.message}`
    : input.message;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    await fetch(WECIRCLE_CS_INTAKE_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Origin: WECIRCLE_CS_ORIGIN,
      },
      body: JSON.stringify({
        clinic: WECIRCLE_CS_CLINIC,
        name: input.contact_name,
        phone: input.phone,
        email: input.email,
        message,
        page: input.page,
      }),
      signal: ctrl.signal,
    }).finally(() => clearTimeout(timer));
  } catch (err) {
    // 연동 실패는 사용자 흐름을 막지 않는다. 로그만 남긴다.
    console.error(
      "wecircle-cs forward failed:",
      err instanceof Error ? err.message : err,
    );
  }
}
