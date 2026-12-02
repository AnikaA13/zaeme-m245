begin;
alter table public.inventory_items add column description text check (char_length(description)<=500);
grant insert(description),update(description) on public.inventory_items to zaeme_writer;
-- Frühere Einträge behalten ihre unbekannte Urheberschaft.
alter table public.shopping_items add column created_by uuid references public.profiles(id) on delete set null;
alter table public.shopping_items alter column created_by set default auth.uid();
create or replace view public.active_inventory with (security_invoker=true) as
select i.id,i.household_id,i.name,i.quantity,i.unit,i.category,i.location,i.expiry_date,i.date_type,i.barcode,i.status,i.created_by,i.version,i.created_at,i.updated_at, totals.reserved_quantity, totals.own_quantity,
  i.quantity-totals.reserved_quantity as free_quantity,
  i.quantity-totals.reserved_quantity+totals.own_quantity as consumable_quantity, i.description
from public.inventory_items i cross join lateral (
  select coalesce(sum(r.quantity),0) as reserved_quantity,
    coalesce(sum(r.quantity) filter (where r.user_id=(select auth.uid())),0) as own_quantity
  from public.reservations r where r.inventory_item_id=i.id and r.household_id=i.household_id
) totals where i.status='active';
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
  if f - 'description' - keys <> '{}'::jsonb then return null; end if;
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
    or private.valid_item_unit(f->>'category',f->>'unit') is not true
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
  if not creating then
    previous := private.lock_item(h,item_id);
    if previous.id is null then return private.failure('NOT_FOUND'); end if;
    if previous.version <> v or previous.status <> 'active' then return private.failure('STALE'); end if;
    select coalesce(sum(r.quantity),0) into reserved from public.reservations r where r.inventory_item_id=item_id;
    if item.quantity < reserved or (reserved > 0 and (item.unit,item.category) <> (previous.unit,previous.category))
      then return private.failure('RESERVED'); end if;
  end if;
  if item.expiry_date is distinct from previous.expiry_date then
    if item.expiry_date < (clock_timestamp() at time zone 'Europe/Zurich')::date then return private.failure('INVALID'); end if;
    reason := private.expiry_error(item.expiry_date,(clock_timestamp() at time zone 'Europe/Zurich')::date,ack);
    if reason is not null then return private.failure(reason); end if;
  end if;
  if creating then
    insert into public.inventory_items(household_id,name,quantity,unit,category,location,expiry_date,date_type,barcode,created_by,description)
      values(h,item.name,item.quantity,item.unit,item.category,item.location,item.expiry_date,item.date_type,item.barcode,c.actor,nullif(btrim(item.description),''))
      returning id,version into item.id,item.version;
  else
    update public.inventory_items i set name=item.name,quantity=item.quantity,unit=item.unit,category=item.category,
      location=item.location,expiry_date=item.expiry_date,date_type=item.date_type,barcode=item.barcode,
      description=case when f ? 'description' then nullif(btrim(item.description),'') else i.description end,
      version=i.version+1,updated_at=clock_timestamp() where i.id=item_id returning i.id,i.version into item.id,item.version;
  end if;
  return private.finish(c,op,action,private.success(item.id,item.version));
exception when check_violation then return private.failure('INVALID');
  when deadlock_detected or serialization_failure then return private.failure('RETRY');
end $$;

commit;
