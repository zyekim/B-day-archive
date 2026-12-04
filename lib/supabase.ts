import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * 공개 클라이언트. 개인 보드 데이터 접근 권한은 부여하지 않는다.
 */
export function createAnonClient() {
  if (!url || !anonKey) {
    throw new Error(
      "Supabase 환경변수가 없습니다. .env.local에 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY를 넣어주세요."
    );
  }
  return createClient(url, anonKey, {
    auth: { persistSession: false },
    // 서버에서 새 쪽지/사진을 읽을 때 이전 Supabase GET 결과를 재사용하지 않는다.
    ...(typeof window === "undefined"
      ? { global: { fetch: (input: RequestInfo | URL, init?: RequestInit) =>
          fetch(input, { ...init, cache: "no-store" }) } }
      : {}),
  });
}

/**
 * 서버 전용. 호출 전 관리자 또는 보드 초대 권한을 확인해야 한다.
 */
export function createServiceClient() {
  if (typeof window !== "undefined") throw new Error("Server-only Supabase client");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY가 없습니다. .env.local에 서버 전용 키를 넣어주세요."
    );
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false },
    global: { fetch: (input: RequestInfo | URL, init?: RequestInit) =>
      fetch(input, { ...init, cache: "no-store" }) },
  });
}

/** 환경변수 존재 여부 (설정 안내 화면 분기용) */
export const supabaseConfigured = Boolean(url && anonKey);

export const SUPABASE_URL = url;
