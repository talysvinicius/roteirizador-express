-- ============================================================
-- Roteirizador Express - Supabase Schema
-- Multi-tenant SaaS for delivery route management
-- ============================================================

-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- ============================================================
-- TENANTS (empresas clientes)
-- ============================================================
create table tenants (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text unique not null,
  plan text not null default 'free', -- free | pro | enterprise
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- PROFILES (extends auth.users)
-- ============================================================
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  tenant_id uuid references tenants(id) on delete cascade,
  role text not null check (role in ('gestor', 'entregador')),
  full_name text not null,
  phone text,
  vehicle_plate text, -- only for entregadores
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- ROUTES (planilhas de entrega por dia)
-- ============================================================
create table routes (
  id uuid primary key default uuid_generate_v4(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  delivery_date date not null,
  created_by uuid not null references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- DELIVERIES (entregas individuais dentro de uma rota)
-- ============================================================
create table deliveries (
  id uuid primary key default uuid_generate_v4(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  route_id uuid not null references routes(id) on delete cascade,
  assigned_to uuid references profiles(id), -- entregador
  sequence_number integer not null default 1,
  recipient_name text not null,
  recipient_phone text,
  address text not null,
  city text not null,
  state text,
  zip_code text,
  latitude numeric(10, 7),
  longitude numeric(10, 7),
  notes text,
  status text not null default 'pending' check (status in ('pending', 'in_transit', 'delivered', 'failed')),
  delivered_at timestamptz,
  failed_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- ROUTE ASSIGNMENTS (quais entregadores foram associados)
-- ============================================================
create table route_assignments (
  id uuid primary key default uuid_generate_v4(),
  route_id uuid not null references routes(id) on delete cascade,
  entregador_id uuid not null references profiles(id) on delete cascade,
  tenant_id uuid not null references tenants(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  unique(route_id, entregador_id)
);

-- ============================================================
-- INDEXES
-- ============================================================
create index idx_profiles_tenant_id on profiles(tenant_id);
create index idx_profiles_role on profiles(role);
create index idx_routes_tenant_id on routes(tenant_id);
create index idx_routes_delivery_date on routes(delivery_date);
create index idx_deliveries_tenant_id on deliveries(tenant_id);
create index idx_deliveries_route_id on deliveries(route_id);
create index idx_deliveries_assigned_to on deliveries(assigned_to);
create index idx_deliveries_status on deliveries(status);
create index idx_route_assignments_route_id on route_assignments(route_id);
create index idx_route_assignments_entregador_id on route_assignments(entregador_id);

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger tenants_updated_at before update on tenants
  for each row execute function update_updated_at();
create trigger profiles_updated_at before update on profiles
  for each row execute function update_updated_at();
create trigger routes_updated_at before update on routes
  for each row execute function update_updated_at();
create trigger deliveries_updated_at before update on deliveries
  for each row execute function update_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table tenants enable row level security;
alter table profiles enable row level security;
alter table routes enable row level security;
alter table deliveries enable row level security;
alter table route_assignments enable row level security;

-- Helper: get current user's tenant_id
create or replace function auth_tenant_id()
returns uuid as $$
  select tenant_id from profiles where id = auth.uid()
$$ language sql security definer stable;

-- Helper: get current user's role
create or replace function auth_role()
returns text as $$
  select role from profiles where id = auth.uid()
$$ language sql security definer stable;

-- TENANTS: users can only see their own tenant
create policy "tenants_select" on tenants
  for select using (id = auth_tenant_id());

-- PROFILES: users see profiles within their tenant
create policy "profiles_select" on profiles
  for select using (tenant_id = auth_tenant_id());

-- PROFILES: gestores can insert entregadores in their tenant
create policy "profiles_insert_gestor" on profiles
  for insert with check (
    tenant_id = auth_tenant_id() and auth_role() = 'gestor'
  );

-- PROFILES: gestores can update entregadores in their tenant
create policy "profiles_update_gestor" on profiles
  for update using (
    tenant_id = auth_tenant_id() and auth_role() = 'gestor'
  );

-- PROFILES: gestores can delete entregadores in their tenant
create policy "profiles_delete_gestor" on profiles
  for delete using (
    tenant_id = auth_tenant_id() and auth_role() = 'gestor'
  );

-- ROUTES: all users in tenant can select
create policy "routes_select" on routes
  for select using (tenant_id = auth_tenant_id());

-- ROUTES: only gestores can insert/update/delete
create policy "routes_insert" on routes
  for insert with check (tenant_id = auth_tenant_id() and auth_role() = 'gestor');

create policy "routes_update" on routes
  for update using (tenant_id = auth_tenant_id() and auth_role() = 'gestor');

create policy "routes_delete" on routes
  for delete using (tenant_id = auth_tenant_id() and auth_role() = 'gestor');

-- DELIVERIES: entregadores see only theirs; gestores see all in tenant
create policy "deliveries_select" on deliveries
  for select using (
    tenant_id = auth_tenant_id() and (
      auth_role() = 'gestor' or assigned_to = auth.uid()
    )
  );

create policy "deliveries_insert" on deliveries
  for insert with check (tenant_id = auth_tenant_id() and auth_role() = 'gestor');

create policy "deliveries_update_gestor" on deliveries
  for update using (tenant_id = auth_tenant_id() and auth_role() = 'gestor');

-- Entregadores can only update status/delivered_at/failed_reason on their deliveries
create policy "deliveries_update_entregador" on deliveries
  for update using (
    tenant_id = auth_tenant_id() and
    auth_role() = 'entregador' and
    assigned_to = auth.uid()
  );

create policy "deliveries_delete" on deliveries
  for delete using (tenant_id = auth_tenant_id() and auth_role() = 'gestor');

-- ROUTE_ASSIGNMENTS
create policy "route_assignments_select" on route_assignments
  for select using (tenant_id = auth_tenant_id());

create policy "route_assignments_insert" on route_assignments
  for insert with check (tenant_id = auth_tenant_id() and auth_role() = 'gestor');

create policy "route_assignments_delete" on route_assignments
  for delete using (tenant_id = auth_tenant_id() and auth_role() = 'gestor');

-- ============================================================
-- FUNCTION: auto-create profile on signup (for gestores via invite)
-- ============================================================
create or replace function handle_new_user()
returns trigger as $$
declare
  v_tenant_id uuid;
  v_role text;
  v_full_name text;
begin
  -- Metadata passed during signup
  v_role := new.raw_user_meta_data->>'role';
  v_full_name := new.raw_user_meta_data->>'full_name';

  if v_role = 'gestor' then
    -- Create a new tenant for this gestor
    insert into tenants (name, slug)
    values (
      coalesce(new.raw_user_meta_data->>'company_name', v_full_name || '''s Company'),
      lower(replace(coalesce(new.raw_user_meta_data->>'company_name', new.email), ' ', '-')) || '-' || substr(new.id::text, 1, 8)
    )
    returning id into v_tenant_id;
  else
    -- Entregadores get tenant_id from metadata (set by gestor)
    v_tenant_id := (new.raw_user_meta_data->>'tenant_id')::uuid;
  end if;

  insert into profiles (id, tenant_id, role, full_name, phone, vehicle_plate)
  values (
    new.id,
    v_tenant_id,
    coalesce(v_role, 'entregador'),
    coalesce(v_full_name, new.email),
    new.raw_user_meta_data->>'phone',
    new.raw_user_meta_data->>'vehicle_plate'
  );

  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ============================================================
-- REALTIME: enable for deliveries (live tracking)
-- ============================================================
alter publication supabase_realtime add table deliveries;
alter publication supabase_realtime add table routes;
