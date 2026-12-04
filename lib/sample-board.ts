import type { BoardData } from "./queries";

/** 공개 체험 전용. 실제 보드·사진·쪽지를 조회하거나 복사하지 않는다. */
export function createSampleBoard(): BoardData {
  const createdAt = "2026-01-01T00:00:00.000Z";
  return {
    displayName: "샘플",
    boardName: "sample",
    board: {
      id: "sample-board",
      friend_name: "sample",
      display_name: "샘플",
      welcome_message: "처음 오셨나요? 반가워요! 🎂\n예시 이미지와 쪽지로 보드를 구경하고,\n좋아요·사진 추가도 가볍게 체험해보세요.",
      created_at: createdAt,
    },
    photos: ["바다로 떠난 날", "작은 생일 파티", "카페에서 쉬어가기", "꽃처럼 반짝이는 하루"].map((caption, index) => ({
      id: `sample-photo-${index + 1}`,
      image_url: `/samples/memory-${index + 1}.svg`,
      caption,
      taken_date: "2026-01-01",
      created_at: createdAt,
      likeCount: 0,
    })),
    comments: [{
      id: "sample-note",
      friend_name: "sample",
      author_name: "예시 친구",
      message: "오늘도 좋은 기억 하나 더! 생일 축하해 🎉\n(공개 체험용 예시 쪽지입니다.)",
      created_at: createdAt,
    }],
    uploads: [],
    likeCount: 0,
    isEmpty: false,
  };
}
