-- 기존 데이터는 유지하고 개인 보드·사진의 공개 접근만 차단한다.
-- 새 앱 배포 후 Supabase SQL Editor에서 전체 실행한다. 재실행 가능.
begin;

alter table public.boards add column if not exists invite_code text
  not null default replace(gen_random_uuid()::text, '-', '');

revoke all on public.boards, public.photos, public.photo_tags, public.board_likes,
  public.board_uploads, public.comments from public, anon, authenticated;
grant all on public.boards, public.photos, public.photo_tags, public.board_likes,
  public.board_uploads, public.comments to service_role;

-- 기존 허용 정책이 있어도 anon/authenticated는 접근할 수 없다.
do $$
declare table_name text;
begin
  foreach table_name in array array['boards','photos','photo_tags','board_likes','board_uploads','comments'] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('drop policy if exists private_boards_server_only on public.%I', table_name);
    execute format('create policy private_boards_server_only on public.%I as restrictive for all to anon, authenticated using (false) with check (false)', table_name);
  end loop;
end $$;

update storage.buckets set public = false where id = 'photos';
drop policy if exists "public read photos bucket" on storage.objects;
drop policy if exists "anon upload to uploads folder" on storage.objects;
drop policy if exists private_photos_server_only on storage.objects;
create policy private_photos_server_only on storage.objects as restrictive
  for all to anon, authenticated
  using (bucket_id <> 'photos') with check (bucket_id <> 'photos');

commit;

-- 결과에는 이름·사진·초대 코드가 포함되지 않는다.
select
  (select not public from storage.buckets where id = 'photos') as photos_private,
  not has_table_privilege('anon', 'public.boards', 'SELECT') as boards_anon_blocked,
  not has_table_privilege('anon', 'public.photos', 'SELECT') as photos_anon_blocked,
  not has_table_privilege('authenticated', 'public.comments', 'INSERT') as comments_direct_insert_blocked,
  not exists (select 1 from public.boards where invite_code is null or length(invite_code) <> 32) as invite_codes_ready;
