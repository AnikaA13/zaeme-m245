begin;
alter table public.shopping_items add column supermarket text check (char_length(supermarket) between 1 and 64),
  add column position bigint;
-- Die bisherige Erfassungsreihenfolge bleibt pro Haushalt erhalten.
alter table public.shopping_items disable trigger signal_shopping;
with ranked as (
  select id,row_number() over(partition by household_id order by created_at,id) as pos from public.shopping_items
)
update public.shopping_items s set position=r.pos from ranked r where s.id=r.id;
alter table public.shopping_items enable trigger signal_shopping;
alter table public.shopping_items alter column position set not null, alter column position set default 0;
alter table public.shopping_items add constraint shopping_position_unique unique(household_id,position) deferrable initially deferred;
grant insert(supermarket,position),update(supermarket,position) on public.shopping_items to zaeme_writer;
grant create on schema public,private to zaeme_writer;
set local role zaeme_writer;
create function private.append_shopping_position() returns trigger language plpgsql set search_path = '' as $$
begin
  perform from public.households h where h.id=new.household_id for update;
  select coalesce(max(s.position),0)+1 into new.position from public.shopping_items s where s.household_id=new.household_id;
  return new;
end $$;

create or replace function public.configure_household(op uuid,h uuid,g uuid,kind text,label text,v bigint)
returns public.rpc_result language plpgsql security definer set search_path = '' as $$
declare c private.operation_context; home public.households;
  n text := regexp_replace(private.clean_name(label),'[[:space:]]+',' ','g');
  options text[]; revision bigint;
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
    options := case kind when 'remove_location' then home.custom_locations else home.custom_categories end;
    if not (n=any(options)) then return private.failure('NOT_FOUND'); end if;
    if exists (select from public.inventory_items i where i.household_id=h and i.status='active'
      and (case kind when 'remove_location' then i.location else i.category end)=n)
    then return private.failure('OPTION_IN_USE'); end if;
  elsif kind <> 'name' then
    options := case kind when 'location' then home.custom_locations else home.custom_categories end;
    if cardinality(options)>=100 or exists (
      select from unnest(options || private.standard_item_options(kind) ||
        (case kind when 'location' then array['Ohne Lagerort','Alle Lagerorte'] else array['Alle Kategorien'] end)) opt
      where lower(opt)=lower(n)
    ) then return private.failure('INVALID'); end if;
  end if;
  update public.households set
    name=case when kind='name' then n else name end,
    custom_locations=case kind when 'location' then array_append(custom_locations,n) when 'remove_location' then array_remove(custom_locations,n) else custom_locations end,
    custom_categories=case kind when 'category' then array_append(custom_categories,n) when 'remove_category' then array_remove(custom_categories,n) else custom_categories end,
    version=version+1,updated_at=clock_timestamp()
    where id=h returning version into revision;
  return private.finish(c,op,'configure_household',private.success(h,revision));
exception when deadlock_detected or serialization_failure then return private.failure('RETRY');
end $$;

create or replace function private.normalized_shopping(fields jsonb, creating boolean) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare
  keys constant text[] := array['name','quantity','unit'];
  f jsonb := fields;
  n text;
  q numeric;
begin
  if jsonb_typeof(f) is distinct from 'object' or f - 'supermarket' - keys <> '{}'::jsonb then return null; end if;
  if creating then f := '{"quantity":null,"unit":null}'::jsonb || f; end if;
  if not (f ?& keys) or jsonb_typeof(f->'name') <> 'string' then return null; end if;
  n := private.clean_name(f->>'name');
  if char_length(n) not between 1 and 100 then return null; end if;
  if f->'quantity' <> 'null'::jsonb or f->'unit' <> 'null'::jsonb then
    q := private.decimal_input(f->'quantity');
    if q is null or q <= 0 or private.valid_quantity(q,f->>'unit') is not true then return null; end if;
  end if;
  if f ? 'supermarket' then
    if jsonb_typeof(f->'supermarket') not in ('null','string') or char_length(f->>'supermarket') > 64 then return null; end if;
    return jsonb_build_object('name',n,'quantity',q::text,'unit',f->>'unit',
      'supermarket',nullif(private.clean_name(f->>'supermarket'),''));
  end if;
  return jsonb_build_object('name',n,'quantity',q::text,'unit',f->>'unit');
end $$;

create or replace function private.write_shopping(action text, op uuid, h uuid, g uuid,
  item_id uuid, fields jsonb, desired jsonb, v bigint) returns public.rpc_result
language plpgsql set search_path = '' as $$
declare
  normalized jsonb;
  c private.operation_context;
  item public.shopping_items;
  receipt public.rpc_result;
  store_name text;
begin
  if action in ('create_shopping','edit_shopping') then
    normalized := private.normalized_shopping(fields, action='create_shopping');
  end if;
  c := private.start_operation(action,op,h,g,jsonb_build_array(item_id,coalesce(normalized,fields),desired,v));
  if (c.reply).ok is not null then return c.reply; end if;
  if action in ('create_shopping','edit_shopping') and normalized is null then return private.failure('INVALID'); end if;
  if action='check_shopping' and jsonb_typeof(desired) is distinct from 'boolean' then return private.failure('INVALID'); end if;
  if action <> 'create_shopping' then
    if item_id is null or v is null or v < 1 then return private.failure('INVALID'); end if;
    select s.* into item from public.shopping_items s where s.household_id=h and s.id=item_id for update;
    if not found then return private.failure('NOT_FOUND'); end if;
    if item.version <> v then return private.failure('STALE'); end if;
  end if;
  case action
    when 'create_shopping' then
      insert into public.shopping_items(household_id,name,quantity,unit,supermarket)
        values (h,normalized->>'name',(normalized->>'quantity')::numeric,normalized->>'unit',normalized->>'supermarket')
        returning * into item;
    when 'edit_shopping' then
      store_name := case when normalized ? 'supermarket' then normalized->>'supermarket' else item.supermarket end;
      if (item.name,item.quantity,item.unit,item.supermarket) is distinct from
         (normalized->>'name',(normalized->>'quantity')::numeric,normalized->>'unit',store_name) then
        update public.shopping_items s set name=normalized->>'name', quantity=(normalized->>'quantity')::numeric,
          unit=normalized->>'unit',supermarket=store_name,version=s.version+1,updated_at=clock_timestamp()
          where s.id=item_id returning * into item;
      end if;
    when 'check_shopping' then
      if item.checked <> desired::boolean then
        update public.shopping_items s set checked=desired::boolean,version=s.version+1,updated_at=clock_timestamp()
          where s.id=item_id returning * into item;
      end if;
    when 'delete_shopping' then
      delete from public.shopping_items s where s.id=item_id;
      item.version := null;
  end case;
  receipt := private.success(item.id,item.version);
  return private.finish(c,op,action,receipt);
exception when deadlock_detected or serialization_failure then return private.failure('RETRY');
end $$;


-- Sämtliche Haushaltsschreibvorgänge halten in start_operation dieselbe Haushaltssperre.
create function public.move_shopping(op uuid,h uuid,g uuid,id uuid,v bigint,up boolean,neighbour uuid)
returns public.rpc_result language plpgsql security definer set search_path = '' as $$
declare c private.operation_context; item public.shopping_items; other public.shopping_items;
begin
  c := private.start_operation('move_shopping',op,h,g,jsonb_build_array(id,v,up,neighbour));
  if (c.reply).ok is not null then return c.reply; end if;
  if up is null or v is null or neighbour is null or id is null then return private.failure('INVALID'); end if;
  select s.* into item from public.shopping_items s where s.household_id=h and s.id=move_shopping.id;
  if not found then return private.failure('NOT_FOUND'); end if;
  if item.version <> v then return private.failure('STALE'); end if;
  if up then
    select s.* into other from public.shopping_items s where s.household_id=h and s.checked=item.checked
      and s.position < item.position order by s.position desc limit 1;
  else
    select s.* into other from public.shopping_items s where s.household_id=h and s.checked=item.checked
      and s.position > item.position order by s.position limit 1;
  end if;
  if other.id is distinct from neighbour then return private.failure('STALE'); end if;
  update public.shopping_items s set position=case when s.id=item.id then other.position else item.position end,
    version=s.version+1,updated_at=clock_timestamp() where s.household_id=h and s.id in (item.id,other.id);
  return private.finish(c,op,'move_shopping',private.success(item.id,item.version+1));
exception when deadlock_detected or serialization_failure then return private.failure('RETRY');
end $$;
reset role;
revoke all on function private.append_shopping_position() from public,anon,authenticated,service_role;
create trigger append_shopping_position before insert on public.shopping_items
  for each row execute function private.append_shopping_position();
revoke create on schema public,private from zaeme_writer;
revoke all on function public.move_shopping(uuid,uuid,uuid,uuid,bigint,boolean,uuid) from public,anon,service_role;
grant execute on function public.move_shopping(uuid,uuid,uuid,uuid,bigint,boolean,uuid) to authenticated;
commit;
