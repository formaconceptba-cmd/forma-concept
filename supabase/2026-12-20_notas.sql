-- Notas sobre la web: los admins tocan la página y dejan qué cambiar (notas.js). Sólo admins leen y escriben.
create table if not exists public.notas_web (
  id bigserial primary key, created_at timestamptz default now(), autor uuid default auth.uid(),
  pagina text not null, sel text, fx real, fy real, px real, py real, ancho int, elemento text,
  texto text not null, estado text not null default 'abierta' check (estado in ('abierta','resuelta')), respuesta text);
alter table public.notas_web enable row level security;
drop policy if exists "admins notas" on public.notas_web;
create policy "admins notas" on public.notas_web for all using (public.is_admin()) with check (public.is_admin());
