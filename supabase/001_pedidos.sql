begin;
create table public.pedidos (
  id bigint generated always as identity primary key,
  propietario uuid not null references auth.users(id) on delete cascade,
  codigo text not null,
  detalle text not null,
  estado text not null check (estado in ('confirmado','en_proceso','entregado')),
  total_centavos integer not null check (total_centavos >= 0),
  unique (propietario,codigo)
);
alter table public.pedidos enable row level security;
revoke all privileges on table public.pedidos from PUBLIC, anon, authenticated;
grant select (id,codigo,detalle,estado,total_centavos) on public.pedidos to authenticated;
create policy pedidos_solo_propios on public.pedidos
  for select to authenticated using ((select auth.uid()) = propietario);
commit;
