-- Creator Studio · Etapa 3 · novas tabelas (rode DEPOIS do schema.sql)

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, store text, price numeric(12,2), commission_pct numeric(6,2),
  link text, category text, received_date date, status text not null default 'Recebido',
  sales_count integer, earnings numeric(12,2), notes text, photo_path text,
  created_at timestamptz not null default now()
);
create table if not exists public.partnerships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  brand text not null, contact text, site text, product_received text,
  ptype text not null default 'Paga', value numeric(12,2), videos_qty integer, delivered_qty integer default 0,
  deadline date, status text not null default 'Prospectar', payment_status text not null default 'Não se aplica',
  paid_date date, links text, history text, notes text,
  created_at timestamptz not null default now()
);
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text, name text not null, product text, deadline date, deliverables text,
  content_link text, status text not null default 'Aguardando análise', notes text,
  created_at timestamptz not null default now()
);
create table if not exists public.lives (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null, live_date date not null default current_date, live_time time,
  status text not null default 'Agendada', products text, offers text, script text,
  welcome_phrases text, low_phrases text, interaction text, buy_ctas text,
  duration_min integer, views integer, peak_viewers integer, clicks integer, sales_count integer,
  commission numeric(12,2), best_products text, notes text,
  created_at timestamptz not null default now()
);
create table if not exists public.hooks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null, category text not null default 'Curiosidade', product_name text, video_title text,
  is_favorite boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.fan_comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null, author text, kind text not null default 'Pergunta', video_ref text,
  status text not null default 'Novo', reply text, notes text,
  created_at timestamptz not null default now()
);
create table if not exists public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  etype text not null default 'Receita', source text not null default 'Comissão TikTok Shop',
  description text, amount numeric(12,2) not null, entry_date date not null default current_date,
  status text not null default 'Concluído', due_date date, campaign text, notes text,
  created_at timestamptz not null default now()
);
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null, remind_at timestamptz not null, kind text not null default 'Outro',
  done boolean not null default false, notes text,
  content_id uuid references public.contents(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.targets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null, metric text not null default 'Outra', target_value numeric not null,
  current_value numeric not null default 0, deadline date, status text not null default 'Em andamento',
  history text, notes text, created_at timestamptz not null default now()
);
create table if not exists public.follower_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null default current_date, followers integer not null,
  created_at timestamptz not null default now()
);

alter table public.contents add column if not exists m_views integer;
alter table public.contents add column if not exists m_likes integer;
alter table public.contents add column if not exists m_comments integer;
alter table public.contents add column if not exists m_shares integer;
alter table public.contents add column if not exists m_sales integer;
alter table public.contents add column if not exists cover_path text;

alter table public.profiles add column if not exists mk_bio text;
alter table public.profiles add column if not exists mk_avg_views text;
alter table public.profiles add column if not exists mk_engagement text;
alter table public.profiles add column if not exists mk_brands text;
alter table public.profiles add column if not exists mk_works text;
alter table public.profiles add column if not exists mk_contact text;
alter table public.profiles add column if not exists mk_formats text;
alter table public.profiles add column if not exists mk_prices text;

alter table public.goals add column if not exists blocks jsonb not null default '[]'::jsonb;

do $$
declare t text;
begin
  foreach t in array array['products','partnerships','campaigns','lives','hooks','fan_comments','finance_entries','reminders','targets','follower_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own_all" on public.%I', t);
    execute format('create policy "own_all" on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
