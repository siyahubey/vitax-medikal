-- =====================================================================
--  Vitax Medikal – Müşteri Takip Paneli veritabanı şeması
--  Supabase > SQL Editor > New query  içine yapıştırıp "Run" deyin.
--  Birden fazla kez çalıştırmak güvenlidir.
-- =====================================================================

create extension if not exists pgcrypto;

-- Ürünler (cihazlar ve beslenme ürünleri)
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  type        text not null default 'beslenme' check (type in ('cihaz','beslenme','diger')),
  price       numeric(12,2) not null default 0,
  period_days integer,              -- 1 adet kaç gün yetiyor (beslenme ürünleri için)
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- Müşteriler (hastalar)
create table if not exists public.customers (
  id                uuid primary key default gen_random_uuid(),
  full_name         text not null,
  phone             text,
  address           text,
  relative_name     text,
  relative_phone    text,
  relative_relation text,
  device_id         uuid references public.products(id) on delete set null,
  product_id        uuid references public.products(id) on delete set null,
  period_days       integer,          -- boşsa ürünün periyodu kullanılır
  status            text not null default 'aktif' check (status in ('aktif','pasif')),
  passive_reason    text,             -- vefat | birakti | diger
  passive_date      date,
  notes             text,
  created_at        timestamptz not null default now()
);

-- Satışlar
create table if not exists public.sales (
  id             uuid primary key default gen_random_uuid(),
  customer_id    uuid not null references public.customers(id) on delete cascade,
  product_id     uuid references public.products(id) on delete set null,
  product_name   text,
  quantity       numeric(10,2) not null default 1,
  unit_price     numeric(12,2) not null default 0,
  total          numeric(12,2) not null default 0,
  sale_date      date not null default current_date,
  next_due       date,                -- bir sonraki satış / hatırlatma tarihi
  paid           boolean not null default true,
  payment_method text,
  note           text,
  reminded_at    timestamptz,         -- hatırlatma mesajı gönderildiği an
  created_at     timestamptz not null default now()
);

create index if not exists sales_customer_idx on public.sales(customer_id);
create index if not exists sales_date_idx     on public.sales(sale_date);
create index if not exists sales_due_idx      on public.sales(next_due);

-- WhatsApp mesaj şablonları
create table if not exists public.templates (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  body       text not null,
  created_at timestamptz not null default now()
);

-- Genel ayarlar (anahtar / değer)
create table if not exists public.settings (
  key   text primary key,
  value jsonb
);

-- ---------------------------------------------------------------------
--  Güvenlik: yalnızca giriş yapmış kullanıcılar okuyup yazabilir.
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['products','customers','sales','templates','settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "panel_kullanicilari" on public.%I', t);
    execute format('create policy "panel_kullanicilari" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
--  Başlangıç mesaj şablonları (tablo boşsa eklenir)
-- ---------------------------------------------------------------------
insert into public.templates (name, body)
select * from (values
  ('Yenileme hatırlatması',
   'Merhaba {ad_soyad}, {urun} ürününüzün yenileme zamanı {tarih} tarihinde geliyor. Siparişinizi hazırlamamızı ister misiniz?' || chr(10) || chr(10) || '{firma} · {firma_tel}'),
  ('Gecikmiş yenileme',
   'Merhaba {ad_soyad}, {urun} ürününüzün yenileme tarihi {tarih} idi. Ürününüz bittiyse hemen gönderebiliriz, bize bu mesajdan dönebilirsiniz.' || chr(10) || chr(10) || '{firma} · {firma_tel}'),
  ('Yakınına hatırlatma',
   'Merhaba {yakini}, {ad_soyad} için kullanılan {urun} ürününün yenileme zamanı {tarih}. Hazırlamamızı ister misiniz?' || chr(10) || chr(10) || '{firma} · {firma_tel}'),
  ('Satış sonrası teşekkür',
   'Merhaba {ad_soyad}, {urun} siparişiniz için teşekkür ederiz. Bir sonraki yenileme tarihiniz {sonraki_tarih}. Sorunuz olursa buradan yazabilirsiniz.' || chr(10) || chr(10) || '{firma}')
) as v(name, body)
where not exists (select 1 from public.templates);

insert into public.settings (key, value) values
  ('company_name',  '"Vitax Medikal"'),
  ('company_phone', '""'),
  ('remind_days',   '3')
on conflict (key) do nothing;
