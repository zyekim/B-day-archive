import assert from "node:assert/strict";
import test from "node:test";
import { createSampleBoard } from "../lib/sample-board";

test("public sample only contains bundled example images and independent state", () => {
  const first = createSampleBoard();
  const second = createSampleBoard();
  assert.equal(first.boardName, "sample");
  assert.equal(first.isEmpty, false);
  assert.ok(first.photos.length >= 4);
  for (const photo of first.photos) {
    assert.match(photo.image_url, /^\/samples\/[\w-]+\.svg$/);
  }
  first.photos[0].likeCount = 1;
  first.comments.push({ id: "local", friend_name: "sample", author_name: "test", message: "local only", created_at: "" });
  assert.equal(second.photos[0].likeCount, 0);
  assert.equal(second.comments.length, 1);
});
