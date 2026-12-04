"use client";

import { useEffect, useRef, useState } from "react";
import { createSampleBoard } from "@/lib/sample-board";
import { SampleBoardContext, type SampleBoardActions } from "@/lib/sample-board-context";
import BoardContent from "./BoardContent";

export default function SampleBoard() {
  const [board, setBoard] = useState(createSampleBoard);
  const objectUrls = useRef<string[]>([]);

  useEffect(() => () => {
    objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const actions: SampleBoardActions = {
    like(photoId) {
      setBoard((current) => ({
        ...current,
        photos: current.photos.map((photo) => photo.id === photoId ? { ...photo, likeCount: 1 } : photo),
      }));
    },
    addNote(author, message) {
      setBoard((current) => ({
        ...current,
        comments: [{ id: crypto.randomUUID(), friend_name: "sample", author_name: author, message, created_at: new Date().toISOString() }, ...current.comments],
      }));
    },
    addPhoto(file, caption) {
      const url = URL.createObjectURL(file);
      objectUrls.current.push(url);
      setBoard((current) => ({
        ...current,
        uploads: [{ id: crypto.randomUUID(), friend_name: "sample", image_url: url, caption: caption || null, created_at: new Date().toISOString() }, ...current.uploads],
      }));
    },
  };

  return (
    <SampleBoardContext.Provider value={actions}>
      <aside className="sticky top-0 z-40 border-b border-paper-line bg-polaroid px-4 py-3 text-center text-sm text-album-navy">
        <strong>공개 샘플 보드</strong>
        <p>예시 이미지·쪽지입니다. 체험한 내용은 이 화면에만 남고 새로고침하면 초기화됩니다.</p>
        <p>추가한 사진은 서버에 업로드되지 않습니다.</p>
      </aside>
      <BoardContent board={board} />
    </SampleBoardContext.Provider>
  );
}
