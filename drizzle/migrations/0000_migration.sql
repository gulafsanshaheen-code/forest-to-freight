
create type public.app_role as enum ('admin','sales','logistics','yard','accounts','management');
create type public.company_kind as enum ('customer','supplier','both','haulier');
create type public.deal_stage as enum ('lead','qualified','quote','negotiation','won','lost');

-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  job_title text,
  avatar_url text,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select, insert, update, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
create or replace function public.has_any_role(_user_id uuid, _roles public.app_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = any(_roles))
$$;
create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
revoke execute on function public.has_any_role(uuid, public.app_role[]) from public, anon;
revoke execute on function public.is_staff(uuid) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;
grant execute on function public.has_any_role(uuid, public.app_role[]) to authenticated, service_role;
grant execute on function public.is_staff(uuid) to authenticated, service_role;

create policy "Staff read profiles" on public.profiles for select to authenticated
  using ((select public.is_staff((select auth.uid()))) or id = (select auth.uid()));
create policy "Own or admin update profile" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Own profile insert" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

create policy "Read own or admin reads roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin inserts roles" on public.user_roles for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin updates roles" on public.user_roles for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin deletes roles" on public.user_roles for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email,''), coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email,''),'@',1)))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- business tables
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind public.company_kind not null default 'customer',
  country text not null default 'United Kingdom',
  city text,
  vat_number text,
  credit_limit numeric(12,2) not null default 0,
  payment_terms_days int not null default 30,
  owner_id uuid,
  created_at timestamptz not null default now()
);
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  full_name text not null,
  email text, phone text, position text,
  created_at timestamptz not null default now()
);
create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  species text not null,
  grade text not null,
  treatment text not null default 'Untreated',
  dimensions text not null,
  origin text not null,
  unit text not null default 'm³',
  list_price numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);
create table public.deals (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  title text not null,
  stage public.deal_stage not null default 'lead',
  value numeric(12,2) not null default 0,
  probability int not null default 10,
  expected_close date,
  position int not null default 0,
  owner_id uuid,
  created_at timestamptz not null default now()
);
create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  deal_id uuid references public.deals(id) on delete set null,
  company_id uuid not null references public.companies(id) on delete cascade,
  status text not null default 'draft',
  total numeric(12,2) not null default 0,
  valid_until date,
  created_at timestamptz not null default now()
);
create table public.sales_orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  company_id uuid not null references public.companies(id) on delete cascade,
  quote_id uuid references public.quotes(id) on delete set null,
  status text not null default 'confirmed',
  incoterm text not null default 'DAP',
  total numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);
create table public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  supplier_id uuid not null references public.companies(id) on delete cascade,
  status text not null default 'ordered',
  currency text not null default 'EUR',
  total numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);
create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  purchase_order_id uuid references public.purchase_orders(id) on delete set null,
  vessel text,
  origin_port text not null,
  destination_port text not null,
  origin_lat numeric, origin_lng numeric, dest_lat numeric, dest_lng numeric,
  etd date, eta date,
  status text not null default 'booked',
  progress int not null default 0,
  containers int not null default 1,
  created_at timestamptz not null default now()
);
create table public.inventory_lots (
  id uuid primary key default gen_random_uuid(),
  lot_code text not null unique,
  product_id uuid not null references public.products(id) on delete cascade,
  shipment_id uuid references public.shipments(id) on delete set null,
  yard_location text not null,
  volume_m3 numeric(10,3) not null default 0,
  status text not null default 'in_stock',
  created_at timestamptz not null default now()
);
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  company_id uuid not null references public.companies(id) on delete cascade,
  sales_order_id uuid references public.sales_orders(id) on delete set null,
  status text not null default 'draft',
  amount numeric(12,2) not null default 0,
  vat numeric(12,2) not null default 0,
  issued_at date not null default current_date,
  due_date date,
  created_at timestamptz not null default now()
);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  amount numeric(12,2) not null,
  method text not null default 'BACS',
  paid_at date not null default current_date,
  created_at timestamptz not null default now()
);
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies(id) on delete cascade,
  deal_id uuid references public.deals(id) on delete cascade,
  kind text not null default 'note',
  notes text not null,
  due_at timestamptz,
  done boolean not null default false,
  user_id uuid,
  created_at timestamptz not null default now()
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  body text,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index on public.contacts(company_id);
create index on public.deals(company_id);
create index on public.deals(stage, position);
create index on public.quotes(company_id);
create index on public.quotes(deal_id);
create index on public.sales_orders(company_id);
create index on public.sales_orders(quote_id);
create index on public.purchase_orders(supplier_id);
create index on public.shipments(purchase_order_id);
create index on public.inventory_lots(product_id);
create index on public.inventory_lots(shipment_id);
create index on public.invoices(company_id);
create index on public.invoices(sales_order_id);
create index on public.payments(invoice_id);
create index on public.activities(company_id);
create index on public.activities(deal_id);
create index on public.notifications(user_id, created_at desc);

grant select, insert, update, delete on public.companies, public.contacts, public.products, public.deals, public.quotes,
  public.sales_orders, public.purchase_orders, public.shipments, public.inventory_lots, public.invoices,
  public.payments, public.activities, public.notifications to authenticated;
grant all on public.companies, public.contacts, public.products, public.deals, public.quotes,
  public.sales_orders, public.purchase_orders, public.shipments, public.inventory_lots, public.invoices,
  public.payments, public.activities, public.notifications to service_role;

alter table public.companies enable row level security;
alter table public.contacts enable row level security;
alter table public.products enable row level security;
alter table public.deals enable row level security;
alter table public.quotes enable row level security;
alter table public.sales_orders enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.shipments enable row level security;
alter table public.inventory_lots enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.activities enable row level security;
alter table public.notifications enable row level security;

-- staff read + role-scoped writes, generated per table
do $$
declare
  r record;
begin
  for r in select * from (values
    ('companies',       '{admin,sales,management}'),
    ('contacts',        '{admin,sales,management}'),
    ('deals',           '{admin,sales,management}'),
    ('quotes',          '{admin,sales,management}'),
    ('activities',      '{admin,sales,management,logistics,yard,accounts}'),
    ('products',        '{admin,management,yard}'),
    ('sales_orders',    '{admin,sales,accounts}'),
    ('purchase_orders', '{admin,logistics,accounts,management}'),
    ('shipments',       '{admin,logistics}'),
    ('inventory_lots',  '{admin,yard,logistics}'),
    ('invoices',        '{admin,accounts}'),
    ('payments',        '{admin,accounts}')
  ) as t(tbl, roles) loop
    execute format('create policy "Staff read %1$s" on public.%1$I for select to authenticated using ((select public.is_staff((select auth.uid()))))', r.tbl);
    execute format('create policy "Writers insert %1$s" on public.%1$I for insert to authenticated with check ((select public.has_any_role((select auth.uid()), %2$L::public.app_role[])))', r.tbl, r.roles);
    execute format('create policy "Writers update %1$s" on public.%1$I for update to authenticated using ((select public.has_any_role((select auth.uid()), %2$L::public.app_role[]))) with check ((select public.has_any_role((select auth.uid()), %2$L::public.app_role[])))', r.tbl, r.roles);
    execute format('create policy "Writers delete %1$s" on public.%1$I for delete to authenticated using ((select public.has_any_role((select auth.uid()), %2$L::public.app_role[])))', r.tbl, r.roles);
  end loop;
end $$;

create policy "Own notifications read" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "Own notifications insert" on public.notifications for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Own notifications update" on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own notifications delete" on public.notifications for delete to authenticated using (user_id = (select auth.uid()));

-- SEED
insert into public.companies (id,name,kind,country,city,vat_number,credit_limit,payment_terms_days) values
('10000000-0000-0000-0000-000000000001','Daugava Sawmills SIA','supplier','Latvia','Riga','LV40003123456',0,45),
('10000000-0000-0000-0000-000000000002','Norrland Timber AB','supplier','Sweden','Sundsvall','SE556123456701',0,60),
('10000000-0000-0000-0000-000000000003','Kuusi Forest Oy','supplier','Finland','Kotka','FI12345678',0,45),
('10000000-0000-0000-0000-000000000004','Baltic Oak Works UAB','supplier','Lithuania','Klaipėda','LT100001234567',0,30),
('10000000-0000-0000-0000-000000000005','Hartley & Sons Builders Merchants','customer','United Kingdom','Leeds','GB123456789',150000,30),
('10000000-0000-0000-0000-000000000006','Thamesmead Joinery Ltd','customer','United Kingdom','London','GB234567891',80000,30),
('10000000-0000-0000-0000-000000000007','Severn Roofing Supplies','customer','United Kingdom','Bristol','GB345678912',60000,45),
('10000000-0000-0000-0000-000000000008','Highland Frame Homes','customer','United Kingdom','Inverness','GB456789123',120000,30),
('10000000-0000-0000-0000-000000000009','Pennine Fencing Co','customer','United Kingdom','Huddersfield','GB567891234',40000,30),
('10000000-0000-0000-0000-000000000010','Cambrian Decking Ltd','customer','United Kingdom','Cardiff','GB678912345',50000,30),
('10000000-0000-0000-0000-000000000011','Dublin Timber Distributors','customer','Ireland','Dublin','IE1234567T',90000,45),
('10000000-0000-0000-0000-000000000012','Humber Haulage Ltd','haulier','United Kingdom','Hull','GB789123456',0,30);

insert into public.contacts (company_id,full_name,email,phone,position) values
('10000000-0000-0000-0000-000000000001','Jānis Ozols','janis@daugava.example','+371 2000 1111','Export Manager'),
('10000000-0000-0000-0000-000000000002','Elin Berg','elin@norrland.example','+46 60 123 456','Sales Director'),
('10000000-0000-0000-0000-000000000003','Mikko Laine','mikko@kuusi.example','+358 40 123 4567','Key Account'),
('10000000-0000-0000-0000-000000000004','Rūta Kazlauskė','ruta@balticoak.example','+370 600 12345','Owner'),
('10000000-0000-0000-0000-000000000005','Graham Hartley','graham@hartley.example','0113 496 0001','Buyer'),
('10000000-0000-0000-0000-000000000006','Priya Shah','priya@thamesmead.example','020 7946 0002','Purchasing Lead'),
('10000000-0000-0000-0000-000000000007','Owen Price','owen@severn.example','0117 496 0003','Branch Manager'),
('10000000-0000-0000-0000-000000000008','Fiona MacLeod','fiona@highland.example','01463 496004','Operations'),
('10000000-0000-0000-0000-000000000009','Dave Holmes','dave@pennine.example','01484 496005','Director'),
('10000000-0000-0000-0000-000000000010','Carys Evans','carys@cambrian.example','029 2049 6006','Buyer'),
('10000000-0000-0000-0000-000000000011','Seán Murphy','sean@dublintimber.example','+353 1 496 0007','Procurement'),
('10000000-0000-0000-0000-000000000012','Lee Turner','lee@humber.example','01482 496008','Planner');

insert into public.products (id,sku,species,grade,treatment,dimensions,origin,list_price) values
('20000000-0000-0000-0000-000000000001','SPR-C16-47x100','Spruce','C16','KD','47 × 100 mm','Latvia',285),
('20000000-0000-0000-0000-000000000002','SPR-C24-47x150','Spruce','C24','KD','47 × 150 mm','Sweden',345),
('20000000-0000-0000-0000-000000000003','RED-U-S-25x150','Redwood (Scots Pine)','Unsorted','KD','25 × 150 mm','Sweden',410),
('20000000-0000-0000-0000-000000000004','RED-5TH-38x89','Redwood (Scots Pine)','Fifths','Tanalised','38 × 89 mm','Finland',330),
('20000000-0000-0000-0000-000000000005','BIR-PLY-18','Birch Plywood','B/BB','—','2440 × 1220 × 18 mm','Latvia',720),
('20000000-0000-0000-0000-000000000006','OAK-QS-27','European Oak','QS Prime','KD','27 mm boards','Lithuania',1650),
('20000000-0000-0000-0000-000000000007','LAR-DECK-28x145','Siberian-style Larch','A','KD','28 × 145 mm decking','Latvia',620),
('20000000-0000-0000-0000-000000000008','SPR-BAT-25x38','Spruce Batten','BS5534','Treated','25 × 38 mm','Finland',260),
('20000000-0000-0000-0000-000000000009','PIN-FEN-22x100','Pine Fence Board','Fencing','Tanalised','22 × 100 mm','Latvia',240),
('20000000-0000-0000-0000-000000000010','OSB3-18','OSB/3','Structural','—','2440 × 1220 × 18 mm','Latvia',390);

insert into public.deals (id,company_id,title,stage,value,probability,expected_close,position) values
('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Q1 C24 framing programme','negotiation',96000,70,current_date+20,0),
('30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000006','Oak boards for staircase contract','quote',38500,50,current_date+30,0),
('30000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000007','BS5534 battens — annual supply','qualified',54000,30,current_date+45,0),
('30000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000008','Timber-frame kit spruce','lead',140000,10,current_date+90,0),
('30000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000009','Fence boards spring stock','won',22000,100,current_date-5,0),
('30000000-0000-0000-0000-000000000006','10000000-0000-0000-0000-000000000010','Larch decking range','quote',31000,55,current_date+25,1),
('30000000-0000-0000-0000-000000000007','10000000-0000-0000-0000-000000000011','Ireland birch ply distribution','negotiation',67000,65,current_date+15,1),
('30000000-0000-0000-0000-000000000008','10000000-0000-0000-0000-000000000005','OSB/3 top-up','lead',12500,15,current_date+60,1),
('30000000-0000-0000-0000-000000000009','10000000-0000-0000-0000-000000000006','Redwood joinery grade','qualified',27500,35,current_date+40,1),
('30000000-0000-0000-0000-000000000010','10000000-0000-0000-0000-000000000007','Roof sarking boards','lost',18000,0,current_date-12,0),
('30000000-0000-0000-0000-000000000011','10000000-0000-0000-0000-000000000008','CLS studwork trial load','lead',9800,20,current_date+35,2),
('30000000-0000-0000-0000-000000000012','10000000-0000-0000-0000-000000000011','Treated carcassing','won',44000,100,current_date-20,1);

insert into public.quotes (id,number,deal_id,company_id,status,total,valid_until) values
('40000000-0000-0000-0000-000000000001','QT-2026-0141','30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000006','sent',38500,current_date+14),
('40000000-0000-0000-0000-000000000002','QT-2026-0142','30000000-0000-0000-0000-000000000006','10000000-0000-0000-0000-000000000010','sent',31000,current_date+21),
('40000000-0000-0000-0000-000000000003','QT-2026-0138','30000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000009','accepted',22000,current_date-2),
('40000000-0000-0000-0000-000000000004','QT-2026-0139','30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','draft',96000,current_date+30),
('40000000-0000-0000-0000-000000000005','QT-2026-0130','30000000-0000-0000-0000-000000000012','10000000-0000-0000-0000-000000000011','accepted',44000,current_date-15);

insert into public.sales_orders (id,number,company_id,quote_id,status,incoterm,total,created_at) values
('50000000-0000-0000-0000-000000000001','SO-2026-0311','10000000-0000-0000-0000-000000000009','40000000-0000-0000-0000-000000000003','confirmed','DAP',22000,now()-interval '4 days'),
('50000000-0000-0000-0000-000000000002','SO-2026-0302','10000000-0000-0000-0000-000000000011','40000000-0000-0000-0000-000000000005','dispatched','CIF',44000,now()-interval '18 days'),
('50000000-0000-0000-0000-000000000003','SO-2026-0295','10000000-0000-0000-0000-000000000005',null,'delivered','DAP',58200,now()-interval '35 days'),
('50000000-0000-0000-0000-000000000004','SO-2026-0288','10000000-0000-0000-0000-000000000006',null,'delivered','EXW',17400,now()-interval '48 days'),
('50000000-0000-0000-0000-000000000005','SO-2026-0315','10000000-0000-0000-0000-000000000008',null,'picking','DAP',33900,now()-interval '1 day');

insert into public.purchase_orders (id,number,supplier_id,status,currency,total,created_at) values
('60000000-0000-0000-0000-000000000001','PO-2026-0087','10000000-0000-0000-0000-000000000001','shipped','EUR',112000,now()-interval '20 days'),
('60000000-0000-0000-0000-000000000002','PO-2026-0088','10000000-0000-0000-0000-000000000002','shipped','SEK',940000,now()-interval '16 days'),
('60000000-0000-0000-0000-000000000003','PO-2026-0089','10000000-0000-0000-0000-000000000003','ordered','EUR',76500,now()-interval '6 days'),
('60000000-0000-0000-0000-000000000004','PO-2026-0090','10000000-0000-0000-0000-000000000004','received','EUR',48200,now()-interval '40 days'),
('60000000-0000-0000-0000-000000000005','PO-2026-0091','10000000-0000-0000-0000-000000000001','ordered','EUR',63000,now()-interval '2 days');

insert into public.shipments (id,reference,purchase_order_id,vessel,origin_port,destination_port,origin_lat,origin_lng,dest_lat,dest_lng,etd,eta,status,progress,containers) values
('70000000-0000-0000-0000-000000000001','SHP-RIX-TIL-0412','60000000-0000-0000-0000-000000000001','MV Baltic Fern','Riga','Tilbury',56.95,24.10,51.46,0.36,current_date-9,current_date+3,'at_sea',72,6),
('70000000-0000-0000-0000-000000000002','SHP-SDL-HUL-0413','60000000-0000-0000-0000-000000000002','MV Nordic Spruce','Sundsvall','Hull',62.39,17.31,53.74,-0.33,current_date-6,current_date+5,'at_sea',48,8),
('70000000-0000-0000-0000-000000000003','SHP-KTK-GRG-0414','60000000-0000-0000-0000-000000000003','MV Kotka Star','Kotka','Grangemouth',60.47,26.95,56.03,-3.70,current_date+4,current_date+14,'booked',0,4),
('70000000-0000-0000-0000-000000000004','SHP-KLJ-BRS-0409','60000000-0000-0000-0000-000000000004','MV Amber Coast','Klaipėda','Bristol',55.71,21.13,51.45,-2.59,current_date-30,current_date-18,'delivered',100,3),
('70000000-0000-0000-0000-000000000005','SHP-RIX-IPS-0415','60000000-0000-0000-0000-000000000005','MV Daugava','Riga','Ipswich',56.95,24.10,52.05,1.15,current_date+9,current_date+18,'booked',0,5),
('70000000-0000-0000-0000-000000000006','SHP-HUL-DUB-0410',null,'MV Irish Larch','Hull','Dublin',53.74,-0.33,53.35,-6.26,current_date-2,current_date+2,'customs',85,2);

insert into public.inventory_lots (lot_code,product_id,shipment_id,yard_location,volume_m3,status) values
('LOT-24801','20000000-0000-0000-0000-000000000001','70000000-0000-0000-0000-000000000004','Bay A1',42.5,'in_stock'),
('LOT-24802','20000000-0000-0000-0000-000000000002','70000000-0000-0000-0000-000000000004','Bay A2',38.0,'in_stock'),
('LOT-24803','20000000-0000-0000-0000-000000000003',null,'Shed 2',21.3,'in_stock'),
('LOT-24804','20000000-0000-0000-0000-000000000004',null,'Bay B1',30.1,'reserved'),
('LOT-24805','20000000-0000-0000-0000-000000000005',null,'Shed 1',12.6,'in_stock'),
('LOT-24806','20000000-0000-0000-0000-000000000006','70000000-0000-0000-0000-000000000004','Shed 3 (dry)',8.4,'in_stock'),
('LOT-24807','20000000-0000-0000-0000-000000000007',null,'Bay C2',16.9,'reserved'),
('LOT-24808','20000000-0000-0000-0000-000000000008',null,'Bay B3',27.0,'in_stock'),
('LOT-24809','20000000-0000-0000-0000-000000000009',null,'Bay D1',33.4,'in_stock'),
('LOT-24810','20000000-0000-0000-0000-000000000010',null,'Shed 1',19.8,'quarantine');

insert into public.invoices (number,company_id,sales_order_id,status,amount,vat,issued_at,due_date) values
('INV-2026-1021','10000000-0000-0000-0000-000000000005','50000000-0000-0000-0000-000000000003','paid',58200,11640,current_date-34,current_date-4),
('INV-2026-1022','10000000-0000-0000-0000-000000000006','50000000-0000-0000-0000-000000000004','overdue',17400,3480,current_date-47,current_date-17),
('INV-2026-1023','10000000-0000-0000-0000-000000000011','50000000-0000-0000-0000-000000000002','sent',44000,0,current_date-17,current_date+28),
('INV-2026-1024','10000000-0000-0000-0000-000000000009','50000000-0000-0000-0000-000000000001','draft',22000,4400,current_date,current_date+30);

insert into public.payments (invoice_id,amount,method,paid_at)
select id, 69840, 'BACS', current_date-5 from public.invoices where number='INV-2026-1021';

insert into public.activities (company_id,deal_id,kind,notes,due_at,done) values
('10000000-0000-0000-0000-000000000005','30000000-0000-0000-0000-000000000001','call','Confirm C24 volumes for Q1 call-offs',now()+interval '1 day',false),
('10000000-0000-0000-0000-000000000006','30000000-0000-0000-0000-000000000002','email','Send oak grading photos',now()+interval '2 days',false),
('10000000-0000-0000-0000-000000000008','30000000-0000-0000-0000-000000000004','meeting','Site visit Inverness factory',now()+interval '7 days',false),
('10000000-0000-0000-0000-000000000001',null,'note','Daugava confirmed loading on MV Baltic Fern',now()-interval '9 days',true);
