-- A shared counter. Phase 7 uses it so devices can ask "what changed since #123?".
create sequence change_seq;

create table shops (
  id uuid primary key,
  name text not null,
  created_at bigint not null
);

create table users (
  id uuid primary key,
  shop_id uuid not null references shops(id),
  name text not null,
  email text not null unique,
  password_hash text not null,
  role text not null check (role in ('owner', 'staff')),
  created_at bigint not null
);
create index users_shop_idx on users (shop_id);

-- Everything below mirrors the records on the device.
-- Money is whole kobo and times are milliseconds, exactly as in the app.

create table products (
  id uuid primary key,
  shop_id uuid not null references shops(id),
  name text not null,
  price_kobo bigint not null check (price_kobo >= 0),
  low_stock_at integer not null default 0,
  updated_at bigint not null,
  deleted_at bigint,
  server_seq bigint not null default nextval('change_seq')
);
create index products_sync_idx on products (shop_id, server_seq);

create table customers (
  id uuid primary key,
  shop_id uuid not null references shops(id),
  name text not null,
  phone text,
  updated_at bigint not null,
  deleted_at bigint,
  server_seq bigint not null default nextval('change_seq')
);
create index customers_sync_idx on customers (shop_id, server_seq);

create table sales (
  id uuid primary key,
  shop_id uuid not null references shops(id),
  customer_id uuid,
  items jsonb not null,
  total_kobo bigint not null,
  paid_kobo bigint not null,
  created_at bigint not null,
  created_by text not null,
  updated_at bigint not null,
  deleted_at bigint,
  server_seq bigint not null default nextval('change_seq')
);
create index sales_sync_idx on sales (shop_id, server_seq);

create table stock_movements (
  id uuid primary key,
  shop_id uuid not null references shops(id),
  product_id uuid not null,
  delta integer not null,
  reason text not null check (reason in ('sale', 'restock', 'adjustment')),
  sale_id uuid,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint,
  server_seq bigint not null default nextval('change_seq')
);
create index stock_movements_sync_idx on stock_movements (shop_id, server_seq);

create table debt_entries (
  id uuid primary key,
  shop_id uuid not null references shops(id),
  customer_id uuid not null,
  amount_kobo bigint not null,
  reason text not null check (reason in ('sale', 'payment', 'adjustment')),
  sale_id uuid,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint,
  server_seq bigint not null default nextval('change_seq')
);
create index debt_entries_sync_idx on debt_entries (shop_id, server_seq);