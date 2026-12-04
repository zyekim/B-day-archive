import { supabaseConfigured, createServiceClient } from "@/lib/supabase";
import { signedPhotos } from "@/lib/private-photos";
import SetupNotice from "@/components/SetupNotice";
import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";
import { isAdmin, login, logout, uploadPhotos, updateTags, deletePhoto, createBoard, updateBoard, deleteBoard, changePassword, deleteBoardUpload, deleteComment } from "./actions";
import type { Photo, PhotoTag, Board, BoardUpload, Comment } from "@/lib/types";

export const dynamic = "force-dynamic";

function LoginGate({ error }: { error?: string }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6">
      <form action={login} className="w-full bg-polaroid p-6 shadow-polaroid">
        <h1 className="mb-4 text-center font-pixel text-lg text-album-navy">주인장 전용</h1>
        <label htmlFor="password" className="mb-2 block font-pixel text-[11px] text-album-navy">
          비밀번호
        </label>
        <input
          id="password"
          name="password"
          type="password"
          className="mb-3 w-full rounded-sm border border-paper-line bg-white/70 px-3 py-2 font-body text-ink outline-none focus-visible:ring-2 focus-visible:ring-stamp-orange"
        />
        {error === "1" && <p className="mb-2 text-sm text-[#c0392b]">비밀번호가 틀렸어요.</p>}
        {error === "noenv" && (
          <p className="mb-2 text-sm text-[#c0392b]">
            어드민 설정을 불러올 수 없어요. SUPABASE_SERVICE_ROLE_KEY 환경변수를 확인해주세요.
          </p>
        )}
        <SubmitButton
          pendingText="확인 중..."
          className="w-full rounded-sm bg-album-navy py-2.5 font-pixel text-[12px] text-white hover:bg-album-navy/90 focus-visible:ring-2 focus-visible:ring-stamp-orange"
        >
          입장
        </SubmitButton>
      </form>
    </main>
  );
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: { error?: string; ok?: string; fail?: string };
}) {
  if (!supabaseConfigured) return <SetupNotice />;
  if (!(await isAdmin())) return <LoginGate error={searchParams.error} />;

  const supabase = createServiceClient();
  const { data: photosData, error: adminDataError } = await supabase
    .from("photos")
    .select("*")
    .order("created_at", { ascending: false });
  const photos = await signedPhotos((photosData ?? []) as Photo[], supabase);

  const { data: tagsData } = await supabase.from("photo_tags").select("*");
  const tags = (tagsData ?? []) as PhotoTag[];

  const { data: boardsData, error: boardsError } = await supabase
    .from("boards")
    .select("*")
    .order("created_at", { ascending: true });
  const boards = (boardsData ?? []) as (Board & { invite_code?: string })[];

  const { data: uploadsData } = await supabase
    .from("board_uploads")
    .select("*")
    .order("created_at", { ascending: false });
  const friendUploads = await signedPhotos((uploadsData ?? []) as BoardUpload[], supabase);

  const { data: commentsData } = await supabase
    .from("comments")
    .select("*")
    .order("created_at", { ascending: false });
  const allComments = (commentsData ?? []) as Comment[];

  const tagMap = new Map<string, string[]>();
  for (const t of tags) {
    const arr = tagMap.get(t.photo_id) ?? [];
    arr.push(t.friend_name);
    tagMap.set(t.photo_id, arr);
  }
  const allNames = Array.from(new Set(tags.map((t) => t.friend_name))).sort();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-pixel text-lg text-album-navy">보드·사진 관리</h1>
        <form action={logout}>
          <SubmitButton pendingText="로그아웃 중..." className="font-pixel text-[11px] text-stamp-orange underline">
            로그아웃
          </SubmitButton>
        </form>
      </div>

      {searchParams.ok === "upload" && !searchParams.fail && (
        <p className="mb-4 rounded-sm bg-[#DFF3E8] px-3 py-2 text-sm text-[#0F6E56]">업로드 완료!</p>
      )}
      {searchParams.ok === "upload" && searchParams.fail && (
        <p className="mb-4 rounded-sm bg-[#FFF3D6] px-3 py-2 text-sm text-[#8A6100]">
          일부만 업로드됐어요 (실패 {searchParams.fail}장). 파일 크기를 확인하고 다시 시도해주세요.
        </p>
      )}
      {searchParams.error === "upfail" && (
        <p className="mb-4 rounded-sm bg-[#FCEBEB] px-3 py-2 text-sm text-[#A32D2D]">
          업로드에 실패했어요. SUPABASE_SERVICE_ROLE_KEY 설정과 파일 크기(장당 5MB 이하 권장)를 확인해주세요.
        </p>
      )}
      {searchParams.ok === "board" && (
        <p className="mb-4 rounded-sm bg-[#DFF3E8] px-3 py-2 text-sm text-[#0F6E56]">보드 생성 완료!</p>
      )}
      {searchParams.ok === "editboard" && (
        <p className="mb-4 rounded-sm bg-[#DFF3E8] px-3 py-2 text-sm text-[#0F6E56]">보드를 수정했어요.</p>
      )}
      {searchParams.ok === "deleteboard" && (
        <p className="mb-4 rounded-sm bg-[#DFF3E8] px-3 py-2 text-sm text-[#0F6E56]">보드를 삭제했어요.</p>
      )}
      {(searchParams.error === "editboard" || searchParams.error === "deleteboard") && (
        <p className="mb-4 rounded-sm bg-[#FCEBEB] px-3 py-2 text-sm text-[#A32D2D]">보드 변경에 실패했어요. 관리자 키와 입력값을 확인해주세요.</p>
      )}
      {adminDataError && (
        <p className="mb-4 rounded-sm bg-[#FCEBEB] px-3 py-2 text-sm text-[#A32D2D]">관리자 키가 유효하지 않아 수정·삭제를 사용할 수 없어요. SUPABASE_SERVICE_ROLE_KEY를 확인해주세요.</p>
      )}
      {boardsError && (
        <p className="mb-4 rounded-sm bg-[#FCEBEB] px-3 py-2 text-sm text-[#A32D2D]">보드 목록을 불러오지 못했어요.</p>
      )}
      {searchParams.error === "nofile" && (
        <p className="mb-4 rounded-sm bg-[#FCEBEB] px-3 py-2 text-sm text-[#A32D2D]">파일을 선택해주세요.</p>
      )}
      {searchParams.error === "noname" && (
        <p className="mb-4 rounded-sm bg-[#FCEBEB] px-3 py-2 text-sm text-[#A32D2D]">친구 이름을 입력해주세요.</p>
      )}
      {searchParams.error === "dupboard" && (
        <p className="mb-4 rounded-sm bg-[#FCEBEB] px-3 py-2 text-sm text-[#A32D2D]">이미 같은 이름의 보드가 있어요.</p>
      )}
      {searchParams.error === "board" && (
        <p className="mb-4 rounded-sm bg-[#FCEBEB] px-3 py-2 text-sm text-[#A32D2D]">보드 생성에 실패했어요. 다시 시도해주세요.</p>
      )}
      {searchParams.ok === "pw" && (
        <p className="mb-4 rounded-sm bg-[#DFF3E8] px-3 py-2 text-sm text-[#0F6E56]">비밀번호가 변경됐어요!</p>
      )}
      {searchParams.error === "pwshort" && (
        <p className="mb-4 rounded-sm bg-[#FCEBEB] px-3 py-2 text-sm text-[#A32D2D]">새 비밀번호는 4자 이상이어야 해요.</p>
      )}
      {searchParams.error === "pwmismatch" && (
        <p className="mb-4 rounded-sm bg-[#FCEBEB] px-3 py-2 text-sm text-[#A32D2D]">새 비밀번호 확인이 일치하지 않아요.</p>
      )}
      {searchParams.error === "pwwrong" && (
        <p className="mb-4 rounded-sm bg-[#FCEBEB] px-3 py-2 text-sm text-[#A32D2D]">현재 비밀번호가 틀렸어요.</p>
      )}
      {(searchParams.error === "pwnodb" || searchParams.error === "pwfail") && (
        <p className="mb-4 rounded-sm bg-[#FCEBEB] px-3 py-2 text-sm text-[#A32D2D]">비밀번호 변경에 실패했어요. DB 연결(SUPABASE_SERVICE_ROLE_KEY)을 확인해주세요.</p>
      )}

      {/* 보드 관리 */}
      <section className="mb-10 rounded-md border border-cork/40 bg-polaroid p-5 shadow-sm">
        <h2 className="mb-3 font-pixel text-[12px] text-album-navy">보드 관리</h2>
        <p className="mb-3 text-xs text-ink/60">보드를 삭제해도 기존 사진·쪽지는 남습니다.</p>

        <form action={createBoard} className="mb-5 grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm text-ink">
            친구 이름
            <input
              name="friend_name"
              required
              maxLength={30}
              placeholder="지혜"
              className="rounded-sm border border-paper-line bg-white/70 px-2 py-1 text-ink"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-ink">
            환영 쪽지 (비우면 기본 문구)
            <input
              name="welcome_message"
              maxLength={80}
              placeholder="지혜야 생일 축하해! 🎂"
              className="rounded-sm border border-paper-line bg-white/70 px-2 py-1 text-ink"
            />
          </label>
          <div className="sm:col-span-2">
            <SubmitButton
              pendingText="만드는 중..."
              className="rounded-sm bg-stamp-orange px-5 py-2 font-pixel text-[11px] text-white hover:brightness-95"
            >
              보드 만들기
            </SubmitButton>
          </div>
        </form>

        <h3 className="mb-2 font-pixel text-[11px] text-album-navy">생성된 보드 ({boards.length})</h3>
        {boards.length === 0 && !boardsError ? (
          <p className="text-sm text-ink/60">아직 만든 보드가 없어요.</p>
        ) : (
          <ul className="divide-y divide-paper-line/60">
            {boards.map((b) => (
              <li key={b.id} className="py-3">
                <div className="flex items-center justify-between gap-3">
                  <Link
                    href={`/${encodeURIComponent(b.friend_name)}`}
                    target="_blank"
                    className="font-pixel text-[12px] text-album-navy underline"
                  >
                    {b.display_name}
                  </Link>
                  <form action={deleteBoard}>
                    <input type="hidden" name="board_id" value={b.id} />
                    <SubmitButton
                      pendingText="삭제 중..."
                      className="shrink-0 font-pixel text-[10px] text-[#c0392b] underline"
                    >
                      삭제
                    </SubmitButton>
                  </form>
                </div>
                <p className="truncate text-xs text-ink/60">{b.welcome_message || "기본 환영 문구"}</p>
                <label className="mt-2 grid gap-1 text-xs text-ink">친구에게 전달할 초대 코드
                  <input readOnly value={b.invite_code ?? "DB 권한 설정을 먼저 적용해주세요"} className="w-full rounded-sm border border-paper-line bg-white px-2 py-1 font-mono" />
                </label>
                <details className="mt-2 text-sm text-ink">
                  <summary className="cursor-pointer text-album-navy underline">수정</summary>
                  <form action={updateBoard} className="mt-2 grid gap-2">
                    <input type="hidden" name="board_id" value={b.id} />
                    <label className="grid gap-1">표시 이름 (보드 주소는 그대로)
                      <input name="display_name" defaultValue={b.display_name} required maxLength={30} className="rounded-sm border border-paper-line bg-white/70 px-2 py-1" />
                    </label>
                    <label className="grid gap-1">환영 쪽지 (비우면 기본 문구)
                      <input name="welcome_message" defaultValue={b.welcome_message ?? ""} maxLength={80} className="rounded-sm border border-paper-line bg-white/70 px-2 py-1" />
                    </label>
                    <SubmitButton pendingText="저장 중..." className="justify-self-start rounded-sm bg-album-navy px-3 py-1 text-xs text-white">저장</SubmitButton>
                  </form>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 업로드 폼 */}
      <form action={uploadPhotos} className="mb-10 rounded-md border border-cork/40 bg-polaroid p-5 shadow-sm">
        <h2 className="mb-3 font-pixel text-[12px] text-album-navy">새 사진 업로드</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm text-ink sm:col-span-2">
            사진 파일 (여러 장 선택 가능)
            <input
              name="files"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              required
              className="text-xs file:mr-2 file:rounded-sm file:border-0 file:bg-album-navy file:px-2 file:py-1 file:text-white"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-ink">
            촬영 날짜 (타임스탬프)
            <input name="taken_date" type="date" className="rounded-sm border border-paper-line bg-white/70 px-2 py-1 text-ink" />
          </label>
          <label className="flex flex-col gap-1 text-sm text-ink">
            캡션 (손글씨)
            <input name="caption" maxLength={60} placeholder="여름 바다에서" className="rounded-sm border border-paper-line bg-white/70 px-2 py-1 text-ink" />
          </label>
          <label className="flex flex-col gap-1 text-sm text-ink sm:col-span-2">
            친구 이름 태그 (콤마로 구분)
            <input
              name="tags"
              list="all-names"
              placeholder="지혜, 민수"
              className="rounded-sm border border-paper-line bg-white/70 px-2 py-1 text-ink"
            />
          </label>
        </div>
        <SubmitButton
          pendingText="업로드 중..."
          className="mt-4 rounded-sm bg-stamp-orange px-5 py-2 font-pixel text-[11px] text-white hover:brightness-95"
        >
          업로드
        </SubmitButton>
      </form>

      <datalist id="all-names">
        {allNames.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>

      {/* 친구가 붙인 사진 관리 */}
      <section className="mb-10 rounded-md border border-cork/40 bg-polaroid p-5 shadow-sm">
        <h2 className="mb-3 font-pixel text-[12px] text-album-navy">
          친구가 붙인 사진 ({friendUploads.length})
        </h2>
        {friendUploads.length === 0 ? (
          <p className="text-sm text-ink/60">아직 친구가 붙인 사진이 없어요.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-3">
            {friendUploads.map((u) => (
              <li key={u.id} className="rounded-sm border border-paper-line bg-white/60 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u.image_url} alt={u.caption || ""} className="mb-1 h-28 w-full rounded-sm object-cover" />
                <p className="mb-1 truncate text-xs text-ink/70">
                  {u.friend_name} 보드 · {u.caption || "캡션 없음"}
                </p>
                <form action={deleteBoardUpload} className="text-right">
                  <input type="hidden" name="upload_id" value={u.id} />
                  <SubmitButton pendingText="삭제 중..." className="font-pixel text-[10px] text-[#c0392b] underline">
                    삭제
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 방명록 쪽지 관리 */}
      <section className="mb-10 rounded-md border border-cork/40 bg-polaroid p-5 shadow-sm">
        <h2 className="mb-3 font-pixel text-[12px] text-album-navy">
          방명록 쪽지 ({allComments.length})
        </h2>
        {allComments.length === 0 ? (
          <p className="text-sm text-ink/60">아직 쪽지가 없어요.</p>
        ) : (
          <ul className="divide-y divide-paper-line/60">
            {allComments.map((c) => (
              <li key={c.id} className="flex items-start justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="text-xs text-ink/60">
                    {c.friend_name} 보드 · {c.author_name}
                  </p>
                  <p className="truncate text-sm text-ink">{c.message}</p>
                </div>
                <form action={deleteComment}>
                  <input type="hidden" name="comment_id" value={c.id} />
                  <SubmitButton pendingText="삭제 중..." className="shrink-0 font-pixel text-[10px] text-[#c0392b] underline">
                    삭제
                  </SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 비밀번호 변경 */}
      <section className="mb-10 rounded-md border border-cork/40 bg-polaroid p-5 shadow-sm">
        <h2 className="mb-3 font-pixel text-[12px] text-album-navy">비밀번호 변경</h2>
        <form action={changePassword} className="grid gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm text-ink">
            현재 비밀번호
            <input
              name="current_password"
              type="password"
              required
              className="rounded-sm border border-paper-line bg-white/70 px-2 py-1 text-ink"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-ink">
            새 비밀번호 (4자 이상)
            <input
              name="new_password"
              type="password"
              required
              minLength={4}
              className="rounded-sm border border-paper-line bg-white/70 px-2 py-1 text-ink"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-ink">
            새 비밀번호 확인
            <input
              name="confirm_password"
              type="password"
              required
              minLength={4}
              className="rounded-sm border border-paper-line bg-white/70 px-2 py-1 text-ink"
            />
          </label>
          <div className="sm:col-span-3">
            <SubmitButton
              pendingText="변경 중..."
              className="rounded-sm bg-album-navy px-5 py-2 font-pixel text-[11px] text-white hover:bg-album-navy/90"
            >
              변경하기
            </SubmitButton>
          </div>
        </form>
      </section>

      {/* 사진 목록 */}
      <h2 className="mb-3 font-pixel text-[12px] text-album-navy">업로드된 사진 ({photos.length})</h2>
      <ul className="grid gap-4 sm:grid-cols-2">
        {photos.map((p) => (
          <li key={p.id} className="rounded-md border border-cork/40 bg-polaroid p-3 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.image_url} alt={p.caption || ""} className="mb-2 h-40 w-full rounded-sm object-cover" />
            <p className="mb-1 text-xs text-ink/70">
              {p.taken_date || "날짜 없음"} · {p.caption || "캡션 없음"}
            </p>
            <form action={updateTags} className="flex items-center gap-2">
              <input type="hidden" name="photo_id" value={p.id} />
              <input
                name="tags"
                list="all-names"
                defaultValue={(tagMap.get(p.id) ?? []).join(", ")}
                placeholder="태그 (콤마 구분)"
                className="flex-1 rounded-sm border border-paper-line bg-white/70 px-2 py-1 text-sm text-ink"
              />
              <SubmitButton
                pendingText="저장 중..."
                className="rounded-sm bg-album-navy px-3 py-1 font-pixel text-[10px] text-white hover:bg-album-navy/90"
              >
                저장
              </SubmitButton>
            </form>
            <form action={deletePhoto} className="mt-2 text-right">
              <input type="hidden" name="photo_id" value={p.id} />
              <SubmitButton
                pendingText="삭제 중..."
                className="font-pixel text-[10px] text-[#c0392b] underline"
              >
                삭제
              </SubmitButton>
            </form>
          </li>
        ))}
      </ul>
    </main>
  );
}
