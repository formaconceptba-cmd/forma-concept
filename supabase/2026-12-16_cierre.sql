-- Cierre del mes para la contadora (Del Gruppo S.R.L.): datos nuevos que hay que guardar y dónde queda cada cierre.

-- 1) Ventas: provincia del comprador y de entrega (las pide el checkout desde ahora)
alter table public.orders add column if not exists provincia text;
alter table public.orders add column if not exists provincia_entrega text;

-- 2) Cobros: un renglón por cobro, con el desglose que manda Nave / Mercado Pago (o el reporte de liquidaciones importado)
create table if not exists public.cobros (
  id bigserial primary key,
  order_id bigint,
  fecha date,
  medio text,                      -- nave / mercadopago / transferencia
  cuotas int default 1,
  bruto numeric default 0,
  comision numeric default 0,      -- sin IVA
  iva_comision numeric default 0,
  costo_cuotas numeric default 0,
  ret_iibb numeric default 0, ret_iva numeric default 0, ret_gan numeric default 0,
  neto numeric default 0,          -- lo que se acreditó
  fecha_acred date,
  ref text,                        -- id de la operación en Nave / Mercado Pago
  origen text default 'panel',     -- panel / import
  cruza boolean default true,      -- false = no se encontró el pedido
  nota text,
  created_at timestamptz default now());
create unique index if not exists cobros_ref_u on public.cobros(medio, ref);  -- sin ref (NULL) se pueden repetir
alter table public.cobros enable row level security;
drop policy if exists cobros_admin on public.cobros;
create policy cobros_admin on public.cobros for all using (public.is_admin()) with check (public.is_admin());

-- 3) Compras y gastos: datos de la factura recibida
alter table public.gastos add column if not exists proveedor text;
alter table public.gastos add column if not exists cuit text;
alter table public.gastos add column if not exists comp_tipo text;      -- A / B / C / Ticket…
alter table public.gastos add column if not exists comp_numero text;
alter table public.gastos add column if not exists concepto text;       -- depósito, envíos, marketing, comisiones, honorarios Franco, honorarios María, otros
alter table public.gastos add column if not exists neto numeric;
alter table public.gastos add column if not exists iva numeric;
alter table public.gastos add column if not exists percepciones numeric;
alter table public.gastos add column if not exists pagada boolean default false;
alter table public.gastos add column if not exists provincia text;
alter table public.gastos add column if not exists pdf_path text;

-- 4) Importaciones: despachos de aduana y pagos al exterior
create table if not exists public.aduana_despachos (
  id bigserial primary key,
  numero text, fecha date,                 -- fecha de oficialización
  pedido_id bigint,                        -- contenedor (eco_pedidos)
  valor_aduana numeric default 0, derechos numeric default 0, tasa_est numeric default 0,
  iva numeric default 0, percep_iva numeric default 0, percep_gan numeric default 0, percep_iibb numeric default 0,
  despachante numeric default 0, flete numeric default 0, seguro numeric default 0, puerto numeric default 0,
  pdfs jsonb default '[]', nota text, created_at timestamptz default now());
alter table public.aduana_despachos enable row level security;
drop policy if exists aduana_admin on public.aduana_despachos;
create policy aduana_admin on public.aduana_despachos for all using (public.is_admin()) with check (public.is_admin());

create table if not exists public.pagos_exterior (
  id bigserial primary key,
  fecha date, proveedor text, usd numeric default 0, tc numeric, banco text, pedido_id bigint,
  pdfs jsonb default '[]', nota text, created_at timestamptz default now());
alter table public.pagos_exterior enable row level security;
drop policy if exists pagos_ext_admin on public.pagos_exterior;
create policy pagos_ext_admin on public.pagos_exterior for all using (public.is_admin()) with check (public.is_admin());

-- 5) Cierres: uno por mes, con estado, la foto de los números y lo que falta adjuntar
create table if not exists public.cierres (
  id bigserial primary key,
  mes text unique not null,                -- AAAA-MM
  estado text default 'borrador' check (estado in ('borrador','enviado')),
  generado_at timestamptz, enviado_at timestamptz,
  resumen jsonb, faltan jsonb default '{}', adjuntos jsonb default '[]',
  xlsx_path text, zip_path text, created_at timestamptz default now());
alter table public.cierres enable row level security;
drop policy if exists cierres_admin on public.cierres;
create policy cierres_admin on public.cierres for all using (public.is_admin()) with check (public.is_admin());

-- 6) Archivos del cierre (Excel, ZIP, PDF de compras y despachos, adjuntos): carpeta privada
insert into storage.buckets (id, name, public) values ('cierres', 'cierres', false) on conflict (id) do nothing;
drop policy if exists cierres_files_admin on storage.objects;
create policy cierres_files_admin on storage.objects for all using (bucket_id = 'cierres' and public.is_admin()) with check (bucket_id = 'cierres' and public.is_admin());

-- 7) Configuración: generación automática el día 3 y a qué WhatsApp se manda
insert into public.config_tienda(key, value) values ('cierre_auto', '1'), ('cierre_whatsapp', '5491139443055') on conflict (key) do nothing;
