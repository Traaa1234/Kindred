-- Kindred initial schema. Run against Neon Postgres.
-- pgvector is enabled for Phase 2 retrieval (embeddings); the column is nullable in Phase 1.

create extension if not exists vector;
create extension if not exists pgcrypto;

create table if not exists passages (
  id           text primary key,
  tradition    text not null,
  author       text not null,
  source       text not null,
  translator   text,
  license      text not null default 'public_domain',
  text_body    text not null,
  themes       text[] not null,
  contexts     text[] not null,
  tone         text not null,
  embedding    vector(1536),
  created_at   timestamptz not null default now()
);

create index if not exists passages_themes_idx   on passages using gin (themes);
create index if not exists passages_contexts_idx on passages using gin (contexts);
create index if not exists passages_tradition_idx on passages (tradition);

create table if not exists reflections (
  id                  uuid primary key default gen_random_uuid(),
  session_id          text not null,
  situation           text not null,
  passage_pool_ids    text[] not null,
  used_passage_ids    text[] not null,
  response_markdown   text not null,
  validation_status   text not null,
  validation_notes    jsonb,
  prompt_version      text not null,
  model               text not null,
  latency_ms          integer,
  created_at          timestamptz not null default now()
);

create index if not exists reflections_session_idx on reflections (session_id, created_at desc);
