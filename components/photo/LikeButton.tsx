"use client";

import { useState } from "react";
import { addBoardLike } from "@/app/[name]/actions";
import { useSampleBoard } from "@/lib/sample-board-context";

/**
 * 하트 스티커 좋아요. 보드당 사진 1회(도장). unique(friend_name, photo_id)로 중복 방지.
 * 삭제 정책이 없어 add-only(한번 찍으면 유지). 클릭 시 도장 애니메이션.
 */
export default function LikeButton({
  photoId,
  boardName,
  initialCount = 0,
  initialLiked = false,
}: {
  photoId: string;
  boardName: string;
  initialCount?: number;
  initialLiked?: boolean;
}) {
  const [liked, setLiked] = useState(initialLiked);
  const sample = useSampleBoard();
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [justStamped, setJustStamped] = useState(false);

  async function like() {
    if (liked || busy) return;
    setBusy(true);
    setError("");
    try {
      if (sample) {
        sample.like(photoId);
        setLiked(true);
        setCount(1);
        setJustStamped(true);
        return;
      }
      await addBoardLike(boardName, photoId);
      setLiked(true);
      setCount((c) => c + 1);
      setJustStamped(true);
    } catch {
      setError("저장 실패: 초대 코드와 연결을 확인해주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <><button
      type="button"
      onClick={like}
      disabled={liked || busy}
      aria-label={liked ? "좋아요 완료" : "좋아요"}
      aria-pressed={liked}
      className="relative grid h-9 w-9 place-items-center rounded-full bg-polaroid shadow-pin outline-none transition focus-visible:ring-2 focus-visible:ring-stamp-orange disabled:cursor-default"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
        <path
          d="M12 21C10 19 2 13 2 8C2 2 9 1 12 6C15 1 22 2 22 8C22 13 14 19 12 21Z"
          fill={liked ? "#E4312B" : "none"}
          stroke="#E4312B"
          strokeWidth="1.8"
          strokeLinejoin="round"
          className={justStamped ? "motion-safe:animate-stamp" : ""}
        />
      </svg>
      {count > 0 && (
        <span className="pointer-events-none absolute -bottom-1 -right-1 rounded-full bg-stamp-orange px-1 text-[10px] font-bold leading-4 text-white">
          {count}
        </span>
      )}
    </button>{error && <span role="alert" className="absolute right-0 top-full z-20 w-40 bg-polaroid p-2 text-xs text-[#c0392b]">{error}</span>}</>
  );
}
