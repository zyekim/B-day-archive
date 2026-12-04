import Link from "next/link";
import { getBoardData } from "@/lib/queries";
import { authorizedBoard } from "@/lib/board-access";
import { signedPhotos } from "@/lib/private-photos";
import BoardContent from "@/components/board/BoardContent";
import SampleBoard from "@/components/board/SampleBoard";
import SubmitButton from "@/components/SubmitButton";
import { unlockBoard, leaveBoard } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function BoardPage({ params, searchParams }: {
  params: { name: string }; searchParams: { invite?: string };
}) {
  if (params.name === "sample") return <SampleBoard />;
  try {
    const access = await authorizedBoard(params.name);
    if (!access) return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
        <form action={unlockBoard} className="bg-polaroid p-6 shadow-polaroid">
          <h1 className="mb-3 font-pixel text-lg text-album-navy">초대받은 친구만 보는 보드</h1>
          <p className="mb-5 text-sm leading-6 text-ink">개인 사진이 담긴 공간이에요. 전달받은 초대 코드를 입력해주세요.</p>
          <input type="hidden" name="name" value={params.name} />
          <label htmlFor="invite-code" className="mb-2 block text-sm text-ink">초대 코드</label>
          <input id="invite-code" name="code" type="password" required maxLength={32} autoComplete="off" autoCapitalize="none" spellCheck={false}
            className="mb-3 w-full rounded-sm border border-paper-line bg-white px-3 py-2 text-ink" />
          {searchParams.invite === "invalid" && <p role="alert" className="mb-3 text-sm text-[#c0392b]">보드 이름과 초대 코드를 다시 확인해주세요.</p>}
          <SubmitButton pendingText="확인 중..." className="w-full rounded-sm bg-album-navy py-3 text-sm text-white">보드 열기</SubmitButton>
          <Link href="/sample" className="mt-5 block text-center text-sm text-album-navy underline">공개 샘플 보드 둘러보기</Link>
          <Link href="/" className="mt-3 block text-center text-xs text-ink underline">다른 이름으로 입장</Link>
        </form>
      </main>
    );
    const board = await getBoardData(access.board.friend_name, access.client, access.board);
    const [photos, uploads] = await Promise.all([
      signedPhotos(board.photos, access.client), signedPhotos(board.uploads, access.client),
    ]);
    return <>
      <form action={leaveBoard} className="flex justify-end bg-polaroid px-4 py-2">
        <input type="hidden" name="name" value={access.board.friend_name} />
        <button className="text-xs text-album-navy underline">보드 잠그고 나가기</button>
      </form>
      <BoardContent board={{ ...board, photos, uploads }} />
    </>;
  } catch {
    return <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 text-center">
      <p>보드를 불러오지 못했어요. 잠시 후 다시 시도해주세요.</p>
      <Link href="/sample" className="mt-4 underline">공개 샘플 둘러보기</Link>
    </main>;
  }
}
