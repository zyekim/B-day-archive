"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { createServiceClient } from "@/lib/supabase";
import { normalizeName, boardLookupNames } from "@/lib/board-name";
import { boardSessionSecret, requireBoardAccess } from "@/lib/board-access";
import { BOARD_SESSION_SECONDS, boardCookieName, createBoardSession, sameInviteCode } from "@/lib/board-session";

export async function unlockBoard(formData: FormData) {
  const name = normalizeName(String(formData.get("name") ?? ""));
  const code = String(formData.get("code") ?? "").trim();
  let allowed = false;
  if (name && name.length <= 100 && /^[a-f0-9]{32}$/.test(code)) {
    try {
      const { data, error } = await createServiceClient().from("boards").select("invite_code")
        .eq("friend_name", name).maybeSingle();
      if (!error && data && sameInviteCode(code, data.invite_code)) {
        cookies().set(boardCookieName(name), createBoardSession(name, boardSessionSecret(data.invite_code)), {
          httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: BOARD_SESSION_SECONDS,
        });
        allowed = true;
      }
    } catch {
      // 연결 실패 시에도 보드 존재 여부를 공개하지 않는다.
    }
  }
  redirect(`/${encodeURIComponent(name)}${allowed ? "" : "?invite=invalid"}`);
}

export async function leaveBoard(formData: FormData) {
  const name = normalizeName(String(formData.get("name") ?? ""));
  cookies().delete(boardCookieName(name));
  redirect("/");
}

export async function addBoardNote(boardName: string, author: string, message: string) {
  const { client, board } = await requireBoardAccess(boardName);
  author = author.trim();
  message = message.trim();
  if (!author || author.length > 20 || !message || message.length > 300) throw new Error("입력 내용을 확인해주세요.");
  const { error } = await client.from("comments").insert({ friend_name: board.friend_name, author_name: author, message });
  if (error) throw new Error("Note could not be saved");
}

export async function addBoardLike(boardName: string, photoId: string) {
  const { client, board } = await requireBoardAccess(boardName);
  if (!/^[a-f0-9-]{36}$/i.test(photoId)) throw new Error("Invalid photo");
  const { data: tag, error: tagError } = await client.from("photo_tags").select("photo_id")
    .eq("photo_id", photoId).in("friend_name", boardLookupNames(board, boardName)).limit(1);
  if (tagError || !tag?.length) throw new Error("Photo is not in this board");
  const { error } = await client.from("board_likes").upsert({ friend_name: board.friend_name, photo_id: photoId }, { onConflict: "friend_name,photo_id", ignoreDuplicates: true });
  if (error) throw new Error("Like could not be saved");
}

export async function addBoardPhoto(boardName: string, formData: FormData) {
  const { client, board } = await requireBoardAccess(boardName);
  const file = formData.get("file");
  const caption = String(formData.get("caption") ?? "").trim();
  const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif" };
  if (!(file instanceof File) || !file.size || file.size > 5 * 1024 * 1024 || !extensions[file.type] || caption.length > 60) throw new Error("Invalid image upload");
  const path = `uploads/${randomUUID()}.${extensions[file.type]}`;
  const { error: uploadError } = await client.storage.from("photos").upload(path, await file.arrayBuffer(), { contentType: file.type, upsert: false });
  if (uploadError) throw new Error("Photo upload failed");
  const { data } = client.storage.from("photos").getPublicUrl(path);
  const { error } = await client.from("board_uploads").insert({ friend_name: board.friend_name, image_url: data.publicUrl, caption: caption || null });
  if (error) {
    await client.storage.from("photos").remove([path]);
    throw new Error("Photo metadata could not be saved");
  }
}
