"use client";

import { useState, type FormEvent } from "react";
import { Send, AlertCircle } from "lucide-react";
import { InquirySuccessModal } from "./InquirySuccessModal";
import { trackGenerateLead } from "@/lib/analytics";

type Status = "idle" | "sending" | "success" | "error";

export function ContactInquiryForm() {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    setErrorMsg(null);
    try {
      const res = await fetch("/api/inquiry/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          form_type: "contact",
          org_name: company || "(미기재)",
          contact_name: name,
          phone,
          email,
          message: subject ? `[${subject}]\n${message}` : message,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(humanizeError(data.error, res.status));
      }
      setStatus("success");
      trackGenerateLead("contact");
      setName("");
      setCompany("");
      setPhone("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch (err) {
      setStatus("error");
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "전송에 실패했습니다. 잠시 후 다시 시도해주세요.",
      );
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-none border border-stone-200 bg-white p-7 md:p-9"
    >
      <h3 className="text-2xl font-bold tracking-tight text-ink">문의하기</h3>
      <p className="mt-2 text-[14px] text-ink-muted">
        아래 양식을 작성해 주시면 빠르게 답변 드리겠습니다.
      </p>

      <div className="mt-6 grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="이름" htmlFor="name" required>
            <input
              id="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="홍길동"
              autoComplete="name"
              className="form-input"
            />
          </Field>
          <Field label="회사명" htmlFor="company">
            <input
              id="company"
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="(선택) 회사 또는 병원명"
              autoComplete="organization"
              className="form-input"
            />
          </Field>
        </div>
        <Field label="연락처" htmlFor="phone" required>
          <input
            id="phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="010-0000-0000"
            autoComplete="tel"
            inputMode="tel"
            className="form-input"
          />
        </Field>
        <Field label="이메일" htmlFor="email" required>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            className="form-input"
          />
        </Field>
        <Field label="제목" htmlFor="subject">
          <input
            id="subject"
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="(선택) 문의 제목"
            className="form-input"
          />
        </Field>
        <Field label="메시지" htmlFor="message" required>
          <textarea
            id="message"
            required
            rows={6}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="문의 내용을 자세히 입력해주세요"
            className="form-input resize-none"
          />
        </Field>
      </div>

      <button
        type="submit"
        disabled={status === "sending"}
        className="mt-7 inline-flex w-full items-center justify-center gap-2 border border-stone-900 bg-stone-900 px-6 py-4 text-base font-bold text-white transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-stone-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === "sending" ? "전송 중…" : "문의하기"}
        {status !== "sending" && <Send size={16} />}
      </button>

      <InquirySuccessModal
        open={status === "success"}
        onClose={() => setStatus("idle")}
      />
      {status === "error" && (
        <div className="mt-4 flex items-start gap-2.5 rounded-none border border-red-200 bg-red-50 p-4 text-[13px] text-red-800">
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
          <div>
            <div className="font-semibold">전송 실패</div>
            <div className="mt-0.5 text-red-700/80">
              {errorMsg ?? "잠시 후 다시 시도해주세요."}
            </div>
          </div>
        </div>
      )}
      {(status === "idle" || status === "success") && (
        <p className="mt-3 text-center text-[12px] text-ink-subtle">
          영업일 기준 1~2일 내 회신
        </p>
      )}
    </form>
  );
}

function humanizeError(code: string | undefined, status: number): string {
  switch (code) {
    case "database-unconfigured":
      return "시스템 점검 중입니다. 잠시 후 다시 시도해주세요.";
    case "missing-fields":
      return "필수 입력값을 모두 채워주세요.";
    case "insert-failed":
      return "저장 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.";
    case "invalid-json":
      return "요청을 처리하지 못했습니다. 페이지를 새로고침 후 다시 시도해주세요.";
    default:
      return `전송에 실패했습니다 (HTTP ${status}).`;
  }
}

function Field({
  label,
  htmlFor,
  required,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 flex items-center gap-1 text-[13px] font-semibold text-ink-muted"
      >
        {label}
        {required && <span className="text-stone-900">*</span>}
      </label>
      {children}
    </div>
  );
}
