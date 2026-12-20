-- Regalo con la compra: texto del regalo que le tocó al pedido (lo arma api/checkout.js)
alter table public.orders add column if not exists regalo text;
