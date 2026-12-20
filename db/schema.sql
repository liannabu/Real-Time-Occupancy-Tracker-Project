create table places (
  id bigint generated always as identity primary key,
  osm_id text unique,
  venue_id text,
  name text not null,
  address text,
  lat double precision,
  lon double precision,
  list_name text, --"study spots", "grocery stores", etc.
  created_at timestamptz default now(),
  forecast jsonb
);

create table forecasts (
  id bigint generated always as identity primary key,
  place_id bigint references places(id) on delete cascade,
  day_int smallint, --BestTime's day index
  hours jsonb, --the day_raw array
  fetched_at timestamptz default now()
);

create table live_readings (
  id bigint generated always as identity primary key,
  place_id bigint references places(id) on delete cascade,
  busyness smallint,
  is_live boolean, --false if fallback to forecast
  recorded_at timestamptz default now()
);
