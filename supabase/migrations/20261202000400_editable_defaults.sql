begin;
-- Die bisherigen Vorgaben bleiben für alle bestehenden Haushalte aktiv.
alter table public.households
  add column default_locations text[] not null default array['Kühlschrank','Gefrierfach','Vorratsschrank','Sonstiges'],
  add column default_categories text[] not null default array['Früchte/Gemüse','Fleisch/Fisch','Brot/Backwaren','Trockenwaren','Getränke','Milchprodukte','Sonstiges'];
grant update(default_locations,default_categories) on public.households to zaeme_writer;
alter table public.inventory_items alter column category drop not null;
-- Die bestehende Kategoriespalte der Lesesicht bleibt für ältere Clients lesbar.
create or replace view public.active_inventory with (security_invoker=true) as
select i.id,i.household_id,i.name,i.quantity,i.unit,coalesce(i.category,'Sonstiges') as category,i.location,i.expiry_date,i.date_type,i.barcode,i.status,i.created_by,i.version,i.created_at,i.updated_at, totals.reserved_quantity, totals.own_quantity,
  i.quantity-totals.reserved_quantity as free_quantity,
  i.quantity-totals.reserved_quantity+totals.own_quantity as consumable_quantity, i.description, i.symbol, i.category as assigned_category
from public.inventory_items i cross join lateral (
  select coalesce(sum(r.quantity),0) as reserved_quantity,
    coalesce(sum(r.quantity) filter (where r.user_id=(select auth.uid())),0) as own_quantity
  from public.reservations r where r.inventory_item_id=i.id and r.household_id=i.household_id
) totals where i.status='active';

grant create on schema public,private to zaeme_writer;
set local role zaeme_writer;
create or replace function public.configure_household(op uuid,h uuid,g uuid,kind text,label text,v bigint)
returns public.rpc_result language plpgsql security definer set search_path = '' as $$
declare c private.operation_context; home public.households;
  n text := regexp_replace(private.clean_name(label),'[[:space:]]+',' ','g');
  options text[]; standard text; revision bigint;
begin
  c := private.start_operation('configure_household',op,h,g,jsonb_build_array(kind,n,v));
  if (c.reply).ok is false then return c.reply; end if;
  if kind='name' and c.owner_id is distinct from c.actor then return private.failure('FORBIDDEN'); end if;
  if (c.reply).ok then return c.reply; end if;
  if kind is null or kind not in ('name','location','category','remove_location','remove_category') or n is null
    or char_length(n) not between 1 and (case when kind='name' then 100 else 48 end)
    or v is null or v < 1 then return private.failure('INVALID'); end if;
  select * into strict home from public.households where id=h;
  if home.version <> v then return private.failure('STALE'); end if;
  if kind in ('remove_location','remove_category') then
    options := case kind when 'remove_location' then home.default_locations || home.custom_locations else home.default_categories || home.custom_categories end;
    if not (n=any(options)) then return private.failure('NOT_FOUND'); end if;
    if exists (select from public.inventory_items i where i.household_id=h and i.status='active'
      and (case kind when 'remove_location' then i.location else i.category end)=n)
    then return private.failure('OPTION_IN_USE'); end if;
  elsif kind <> 'name' then
    select opt into standard from unnest(private.standard_item_options(kind)) opt where lower(opt)=lower(n);
    options := case kind when 'location' then home.custom_locations else home.custom_categories end;
    if (standard is null and cardinality(options)>=100) or exists (
      select from unnest(options || (case kind when 'location' then home.default_locations else home.default_categories end) ||
        (case kind when 'location' then array['Ohne Lagerort','Alle Lagerorte'] else array['Alle Kategorien'] end)) opt
      where lower(opt)=lower(n)
    ) then return private.failure('INVALID'); end if;
  end if;
  update public.households set
    name=case when kind='name' then n else name end,
    default_locations=case when kind='location' and standard is not null then array_append(default_locations,standard) when kind='remove_location' then array_remove(default_locations,n) else default_locations end,
    custom_locations=case when kind='location' and standard is null then array_append(custom_locations,n) when kind='remove_location' then array_remove(custom_locations,n) else custom_locations end,
    default_categories=case when kind='category' and standard is not null then array_append(default_categories,standard) when kind='remove_category' then array_remove(default_categories,n) else default_categories end,
    custom_categories=case when kind='category' and standard is null then array_append(custom_categories,n) when kind='remove_category' then array_remove(custom_categories,n) else custom_categories end,
    version=version+1,updated_at=clock_timestamp()
    where id=h returning version into revision;
  return private.finish(c,op,'configure_household',private.success(h,revision));
exception when deadlock_detected or serialization_failure then return private.failure('RETRY');
end $$;

create or replace function private.check_item_options() returns trigger
language plpgsql set search_path = '' as $$
declare home public.households;
begin
  select * into home from public.households where id=new.household_id;
  -- NOT NULL und Fremdschlüssel melden fehlende Haushalte weiterhin selbst.
  if not found then return new; end if;
  if (new.category is not null and not (new.category = any(home.default_categories || home.custom_categories)))
    or (new.location is not null and not (new.location = any(home.default_locations || home.custom_locations)))
  then raise check_violation using message='Ungültige Haushaltsauswahl'; end if;
  return new;
end $$;
create or replace function private.normalized_item(fields jsonb, creating boolean) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare
  keys constant text[] := array['name','quantity','unit','category','location','expiry_date','date_type','barcode'];
  f jsonb := fields;
  q numeric;
  n text;
  d text;
begin
  if jsonb_typeof(f) is distinct from 'object' then return null; end if;
  if f ? 'description' and (jsonb_typeof(f->'description') not in ('null','string') or char_length(f->>'description') > 500) then return null; end if;
  if f - 'description' - 'symbol' - keys <> '{}'::jsonb then return null; end if;
  if creating then
    f := '{"quantity":"1","unit":"Stück","category":"Sonstiges","location":null,"expiry_date":null,"date_type":null,"barcode":null}'::jsonb || f;
  end if;
  if not (f ?& keys) or exists (
    select from jsonb_each(f) e where jsonb_typeof(e.value) not in ('string','null')
  ) then return null; end if;
  n := private.clean_name(f->>'name');
  q := private.decimal_input(f->'quantity');
  d := f->>'expiry_date';
  if n is null or char_length(n) not between 1 and 100 or q is null or q <= 0
    or private.valid_quantity(q,f->>'unit') is not true
    or ((f->>'category') is not null and private.valid_item_unit(f->>'category',f->>'unit') is not true)
    or (d is null) <> ((f->>'date_type') is null)
    or (d is not null and (d !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or not pg_input_is_valid(d,'date')))
  then return null; end if;
  return f || jsonb_build_object('name',n,'quantity',q::text);
end $$;

create or replace function private.write_item(creating boolean, op uuid, h uuid, g uuid, item_id uuid, fields jsonb, v bigint, ack jsonb)
returns public.rpc_result language plpgsql set search_path = '' as $$
declare
  action text := case when creating then 'create_item' else 'edit_item' end;
  f jsonb := private.normalized_item(fields,creating);
  c private.operation_context;
  previous public.inventory_items;
  item public.inventory_items;
  reserved numeric;
  reason text;
begin
  c := private.start_operation(action,op,h,g,jsonb_build_array(item_id,coalesce(f,fields),v,ack));
  if (c.reply).ok is not null then return c.reply; end if;
  if f is null or jsonb_typeof(ack) is distinct from 'boolean'
     or (not creating and (v is null or v < 1 or item_id is null)) then return private.failure('INVALID'); end if;
  item := jsonb_populate_record(null::public.inventory_items,f);
  if creating and not (fields ? 'category') and not exists (
    select from public.households t where t.id=h and 'Sonstiges'=any(t.default_categories)
  ) then item.category := null; end if;
  if not creating then
    previous := private.lock_item(h,item_id);
    if previous.id is null then return private.failure('NOT_FOUND'); end if;
    if previous.version <> v or previous.status <> 'active' then return private.failure('STALE'); end if;
    select coalesce(sum(r.quantity),0) into reserved from public.reservations r where r.inventory_item_id=item_id;
    if item.quantity < reserved or (reserved > 0 and (item.unit,item.category) is distinct from (previous.unit,previous.category))
      then return private.failure('RESERVED'); end if;
  end if;
  if item.expiry_date is distinct from previous.expiry_date then
    if item.expiry_date < (clock_timestamp() at time zone 'Europe/Zurich')::date then return private.failure('INVALID'); end if;
    reason := private.expiry_error(item.expiry_date,(clock_timestamp() at time zone 'Europe/Zurich')::date,ack);
    if reason is not null then return private.failure(reason); end if;
  end if;
  if creating then
    insert into public.inventory_items(household_id,name,quantity,unit,category,location,expiry_date,date_type,barcode,created_by,description,symbol)
      values(h,item.name,item.quantity,item.unit,item.category,item.location,item.expiry_date,item.date_type,item.barcode,c.actor,nullif(btrim(item.description),''),item.symbol)
      returning id,version into item.id,item.version;
  else
    update public.inventory_items i set name=item.name,quantity=item.quantity,unit=item.unit,category=item.category,
      location=item.location,expiry_date=item.expiry_date,date_type=item.date_type,barcode=item.barcode,
      symbol=case when f ? 'symbol' then item.symbol else i.symbol end,
      description=case when f ? 'description' then nullif(btrim(item.description),'') else i.description end,
      version=i.version+1,updated_at=clock_timestamp() where i.id=item_id returning i.id,i.version into item.id,item.version;
  end if;
  return private.finish(c,op,action,private.success(item.id,item.version));
exception when check_violation then return private.failure('INVALID');
  when deadlock_detected or serialization_failure then return private.failure('RETRY');
end $$;


reset role;
revoke create on schema public,private from zaeme_writer;
commit;
