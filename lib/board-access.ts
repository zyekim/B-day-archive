import { cookies } from "next/headers";
import { createServiceClient } from "./supabase";
import { normalizeName } from "./board-name";
import { boardCookieName, verifyBoardSession } from "./board-session";
import type { Board } from "./types";

export function boardSessionSecret(inviteCode: string) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Board access is not configured");
  return `board-session:${key}:${inviteCode}`;
}

export async function authorizedBoard(rawName: string) {
  const name = normalizeName(rawName);
  const session = cookies().get(boardCookieName(name))?.value;
  if (!session) return null;
  const client = createServiceClient();
  const { data, error } = await client.from("boards")
    .select("id,friend_name,display_name,welcome_message,created_at,invite_code")
    .eq("friend_name", name).maybeSingle();
  if (error) throw new Error("Board access could not be checked");
  if (!data?.invite_code || !verifyBoardSession(session, name, boardSessionSecret(data.invite_code))) return null;
  const { invite_code: _inviteCode, ...board } = data;
  return { client, board: board as Board };
}

export async function requireBoardAccess(rawName: string) {
  const access = await authorizedBoard(rawName);
  if (!access) throw new Error("초대 코드를 확인해주세요.");
  return access;
}
