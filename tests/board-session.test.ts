import { test } from "node:test";
import assert from "node:assert/strict";
import { boardCookieName, createBoardSession, verifyBoardSession, sameInviteCode, BOARD_SESSION_SECONDS } from "../lib/board-session";
import { photoStoragePath } from "../lib/storage-path";

test("보드 세션은 위조·다른 보드·만료·코드 교체 시 거절한다", () => {
  const now = 100000;
  const token = createBoardSession("friend", "secret:code1", now);
  assert.equal(verifyBoardSession(token, "friend", "secret:code1", now), true);
  assert.equal(verifyBoardSession(token, "other", "secret:code1", now), false);
  assert.equal(verifyBoardSession(token, "friend", "secret:code2", now), false);
  assert.equal(verifyBoardSession(token, "friend", "secret:code1", now + BOARD_SESSION_SECONDS * 1000), false);
  assert.equal(verifyBoardSession(`x${token}`, "friend", "secret:code1", now), false);
  for (const invalid of [undefined, "", "x", "x.y.z", "x.!", "a".repeat(1025)]) {
    assert.equal(verifyBoardSession(invalid, "friend", "secret:code1", now), false);
  }
  assert.notEqual(boardCookieName("friend"), boardCookieName("other"));
});

test("초대 코드는 동일한 유효 코드만 허용한다", () => {
  const code = "a".repeat(32);
  assert.equal(sameInviteCode(code, code), true);
  assert.equal(sameInviteCode("b".repeat(32), code), false);
  assert.equal(sameInviteCode("", ""), false);
});

test("서명할 사진은 같은 프로젝트의 photos 버킷 경로만 허용한다", () => {
  const base = "https://example.supabase.co";
  const prefix = `${base}/storage/v1/object/public/photos/`;
  assert.equal(photoStoragePath(`${prefix}uploads/one%20photo.jpg`, base), "uploads/one photo.jpg");
  for (const invalid of ["https://other.supabase.co/storage/v1/object/public/photos/a.jpg", `${base}/storage/v1/object/public/other/a.jpg`, `${prefix}%2e%2e%2fsecret`, `${prefix}%broken`, "not-a-url", prefix]) {
    assert.equal(photoStoragePath(invalid, base), null);
  }
});
