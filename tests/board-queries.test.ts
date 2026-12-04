import assert from "node:assert/strict";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";
import { getBoardData } from "../lib/queries";

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
}

function fixtureClient(options: { photoGate?: Promise<void>; failTable?: string } = {}) {
  const started: string[] = [];
  const photosStarted = deferred();
  const fixtures: Record<string, unknown> = {
    boards: { id: "board-1", friend_name: "alice", display_name: "앨리스", welcome_message: null },
    photo_tags: [{ photo_id: "photo-1" }, { photo_id: "photo-1" }],
    photos: [{ id: "photo-1", image_url: "https://example.test/photo.jpg", caption: "test" }],
    board_likes: [{ photo_id: "photo-1" }],
    board_uploads: [{ id: "upload-1" }],
    comments: [{ id: "comment-1" }],
  };
  const client = createClient("https://example.supabase.co", "test-anon-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input) => {
        const url = new URL(String(input));
        const table = url.pathname.split("/").pop()!;
        started.push(table);
        if (table === "photos") {
          photosStarted.resolve();
          await options.photoGate;
          assert.equal(url.searchParams.get("id"), "in.(photo-1)");
        }
        const failed = table === options.failTable;
        return new Response(JSON.stringify(failed ? { message: "query failed", code: "test" } : fixtures[table]), {
          status: failed ? 400 : 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  });
  return { client, started, photosStarted };
}

test("slow photo lookup does not block independent board queries", async () => {
  const gate = deferred();
  const { client, started, photosStarted } = fixtureClient({ photoGate: gate.promise });
  const result = getBoardData("Alice", client);
  try {
    await photosStarted.promise;
    assert.deepEqual(new Set(started), new Set([
      "boards", "photo_tags", "photos", "board_likes", "board_uploads", "comments",
    ]));
  } finally {
    gate.resolve();
    await result;
  }
});

test("parallel reads preserve canonical names, photo likes and board content", async () => {
  const { client } = fixtureClient();
  const data = await getBoardData("Alice", client);
  assert.equal(data.boardName, "alice");
  assert.equal(data.displayName, "앨리스");
  assert.equal(data.photos.length, 1);
  assert.equal(data.photos[0].likeCount, 1);
  assert.equal(data.likeCount, 1);
  assert.equal(data.uploads.length, 1);
  assert.equal(data.comments.length, 1);
  assert.equal(data.isEmpty, false);
});

test("a failed independent query still rejects instead of returning partial board data", async () => {
  const { client } = fixtureClient({ failTable: "comments" });
  await assert.rejects(getBoardData("Alice", client), { message: "query failed" });
});
