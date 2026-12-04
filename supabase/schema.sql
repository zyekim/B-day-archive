-- ============================================================
-- 생일 추억 보드 · Supabase 스키마
-- Supabase 대시보드 → SQL Editor에 아래 전체를 붙여넣고 실행하세요.
-- 새 프로젝트는 이 파일 실행 후 private-boards.sql도 실행하세요.
-- ============================================================

-- 1) 테이블 --------------------------------------------------
create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  taken_date date,
  caption text,
  created_at timestamptz default now()
);

create table if not exists photo_tags (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid references photos(id) on delete cascade,
  friend_name text not null
);
create index if not exists idx_photo_tags_name on photo_tags (lower(friend_name));

create table if not exists board_likes (
  id uuid primary key default gen_random_uuid(),
  friend_name text not null,
  photo_id uuid references photos(id) on delete cascade,
  created_at timestamptz default now(),
  unique (friend_name, photo_id)
);

create table if not exists board_uploads (
  id uuid primary key default gen_random_uuid(),
  friend_name text not null,
  image_url text not null,
  caption text,
  created_at timestamptz default now()
);

create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  friend_name text not null,          -- 보드 주인(누구의 보드인지)
  author_name text not null,          -- 쪽지 남긴 사람
  message text not null,
  created_at timestamptz default now()
);

-- 어드민 설정 (비밀번호 해시 저장 · 단일 행 · RLS 정책 없음 = anon 접근 차단)
create table if not exists admin_config (
  id int primary key default 1 check (id = 1),
  password_hash text not null,   -- 형식: scrypt salt:hash (hex)
  updated_at timestamptz default now()
);
alter table admin_config enable row level security;

create table if not exists boards (
  id uuid primary key default gen_random_uuid(),
  friend_name text not null unique,   -- 정규화(소문자·trim)된 이름
  display_name text not null,         -- 표시용 원본 이름
  welcome_message text,               -- 보드별 환영 쪽지 (null이면 기본 문구)
  invite_code text not null default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz default now()
);
create index if not exists idx_boards_name on boards (lower(friend_name));

-- 2) Storage 버킷 -------------------------------------------
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

-- 3) RLS: 데이터 접근은 권한 확인을 거친 서버에서만 허용 ----
alter table photos enable row level security;
alter table photo_tags enable row level security;
alter table board_likes enable row level security;
alter table board_uploads enable row level security;
alter table comments enable row level security;
alter table boards enable row level security;

-- 허용 정책 없음: anon/authenticated 접근 차단. service_role만 RLS 우회.
-- 기존 프로젝트의 공개 정책·권한 회수는 private-boards.sql에서 처리한다.
