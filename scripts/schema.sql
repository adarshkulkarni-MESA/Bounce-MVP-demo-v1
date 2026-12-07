drop table if exists agent_runs, rider_complaints, service_parts, service_events, scooters, riders, mechanics, hubs, parts_catalog, meta cascade;

create table meta (key text primary key, value text not null);

create table hubs (
  id text primary key, name text not null, city text not null, bays int not null, areas text not null default ''
);

create table mechanics (
  id text primary key, name text not null, role text not null, hub_id text references hubs(id),
  joined_on date not null
);

create table riders (
  id text primary key, name text not null, platform text not null, joined_on date not null,
  tier text not null
);

create table parts_catalog (
  code text primary key, name text not null, category text not null, unit_cost int not null,
  life_km int not null, weibull_k numeric not null, supplier text not null
);

create table scooters (
  id text primary key, reg_no text not null, vin text not null, model text not null,
  hub_id text not null references hubs(id), rider_id text references riders(id),
  commissioned_on date not null, odometer_km int not null, status text not null,
  battery_soh numeric not null, battery_cycles int not null, last_service_at timestamptz,
  km_at_last_service int not null default 0, area text not null default ''
);

create table service_events (
  id text primary key, scooter_id text not null references scooters(id),
  performed_at timestamptz not null, hub_id text not null references hubs(id),
  mechanic_id text references mechanics(id), signed_off_by text references mechanics(id),
  kind text not null, category text not null, symptom text not null, diagnosis text not null,
  action text not null, labor_min int not null, cost_inr int not null, odometer_km int not null,
  outcome text not null, test_ride boolean not null, photos int not null default 0,
  repeat_of text, source text not null default 'seed'
);
create index on service_events (scooter_id, performed_at desc);

create table service_parts (
  id bigserial primary key, event_id text not null references service_events(id) on delete cascade,
  scooter_id text not null, part_code text not null references parts_catalog(code),
  qty int not null default 1, unit_cost int not null, batch text not null, replaced_at timestamptz not null,
  odometer_km int not null, reason text not null, prev_batch text, prev_life_km int
);
create index on service_parts (scooter_id, replaced_at desc);
create index on service_parts (part_code, batch);

create table rider_complaints (
  id text primary key, scooter_id text not null references scooters(id), rider_id text references riders(id),
  reported_at timestamptz not null, category text not null, text text not null, severity int not null,
  after_event_id text, hours_after_service numeric, resolved boolean not null default true
);
create index on rider_complaints (scooter_id, reported_at desc);

create table agent_runs (
  id bigserial primary key, created_at timestamptz not null default now(), scooter_id text,
  input text not null, output jsonb not null, engine text not null, model text, latency_ms int,
  committed boolean not null default false, edited boolean not null default false, flags jsonb
);
