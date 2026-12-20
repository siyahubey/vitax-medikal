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

-- =====================================================================
--  Sürüm 2: TC kimlik, yoğun bakım durumu, cihazlar, tutanaklar
-- =====================================================================

alter table public.customers add column if not exists tc_no          text;
alter table public.customers add column if not exists relative_tc_no text;
alter table public.customers add column if not exists icu_date       date;   -- yoğun bakıma giriş
alter table public.customers add column if not exists icu_note       text;   -- hastane / not
alter table public.customers drop constraint if exists customers_status_check;
alter table public.customers add constraint customers_status_check
  check (status in ('aktif','yogun_bakim','pasif'));

-- Seri numaralı cihazlar
create table if not exists public.devices (
  id            uuid primary key default gen_random_uuid(),
  brand         text not null,
  model         text not null,
  serial_no     text not null,
  purchase_date date,
  status        text not null default 'depoda' check (status in ('depoda','serviste','arizali','hurda')),
  notes         text,
  created_at    timestamptz not null default now()
);
create unique index if not exists devices_serial_uq on public.devices (lower(serial_no));

-- Cihazın hastaya konsinye / emanet / satış olarak verilmesi ve iadesi
create table if not exists public.device_assignments (
  id          uuid primary key default gen_random_uuid(),
  device_id   uuid not null references public.devices(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  kind        text not null default 'konsinye' check (kind in ('konsinye','emanet','satis')),
  start_date  date not null default current_date,
  end_date    date,                 -- boşsa cihaz hâlâ hastada
  note        text,
  created_at  timestamptz not null default now()
);
create index if not exists assignments_device_idx   on public.device_assignments(device_id);
create index if not exists assignments_customer_idx on public.device_assignments(customer_id);

-- Tutanaklar / evraklar (PDF dosyası Storage'da)
create table if not exists public.documents (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  doc_type    text,
  doc_date    date not null default current_date,
  customer_id uuid references public.customers(id) on delete set null,
  device_id   uuid references public.devices(id) on delete set null,
  file_path   text,
  file_size   integer,
  pages       integer,
  notes       text,
  created_at  timestamptz not null default now()
);
create index if not exists documents_customer_idx on public.documents(customer_id);

do $$
declare t text;
begin
  foreach t in array array['devices','device_assignments','documents'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "panel_kullanicilari" on public.%I', t);
    execute format('create policy "panel_kullanicilari" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Tutanak PDF'leri için gizli dosya alanı (yalnızca giriş yapanlar erişir)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tutanaklar', 'tutanaklar', false, 52428800, array['application/pdf'])
on conflict (id) do nothing;

drop policy if exists "tutanak_oku"  on storage.objects;
drop policy if exists "tutanak_ekle" on storage.objects;
drop policy if exists "tutanak_guncelle" on storage.objects;
drop policy if exists "tutanak_sil"  on storage.objects;
create policy "tutanak_oku"      on storage.objects for select to authenticated using (bucket_id = 'tutanaklar');
create policy "tutanak_ekle"     on storage.objects for insert to authenticated with check (bucket_id = 'tutanaklar');
create policy "tutanak_guncelle" on storage.objects for update to authenticated using (bucket_id = 'tutanaklar');
create policy "tutanak_sil"      on storage.objects for delete to authenticated using (bucket_id = 'tutanaklar');
