-- Only the two RPCs are exposed through the Data API. Leave this schema private.
begin;
create schema if not exists sprachraum_private;
revoke all on schema sprachraum_private from public, anon, authenticated;
grant usage on schema sprachraum_private to authenticated;

create table sprachraum_private.heads (
  owner uuid primary key references auth.users(id) on delete cascade,
  version bigint not null default 0 check (version >= 0),
  epoch uuid not null
);
create table sprachraum_private.parts (
  owner uuid not null references sprachraum_private.heads(owner) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  version bigint not null,
  payload jsonb not null,
  primary key(owner, name)
);
create index parts_since on sprachraum_private.parts(owner, version);
-- One receipt per browser, even when the network loses a successful response.
create table sprachraum_private.receipts (
  owner uuid not null references sprachraum_private.heads(owner) on delete cascade,
  device uuid not null,
  operation uuid not null,
  version bigint not null,
  primary key(owner, device)
);
do $setup$
declare tab text;
begin
  foreach tab in array array['heads','parts','receipts'] loop
    execute format('alter table sprachraum_private.%I enable row level security',tab);
    execute format('revoke all on sprachraum_private.%I from public, anon, authenticated',tab);
    execute format('grant select,insert,update on sprachraum_private.%I to authenticated',tab);
    execute format('create policy own_book on sprachraum_private.%I for all to authenticated
      using ((select auth.uid()) = owner)
      with check ((select auth.uid()) = owner)',tab);
  end loop;
end
$setup$;

-- STABLE reads a consistent version/parts pair. A missing head is distinct from an empty diff.
create or replace function public.sprachraum_pull(p_owner uuid, p_since bigint)
returns jsonb language plpgsql stable security invoker set search_path = ''
as $pull$
begin
  if auth.uid() is null or auth.uid() is distinct from p_owner then
    raise insufficient_privilege;
  end if;
  return coalesce((
    select jsonb_build_object('version',h.version,'epoch',h.epoch,'parts',
       coalesce((select jsonb_object_agg(p.name,p.payload) from sprachraum_private.parts p
         where p.owner=h.owner and p.version>p_since),'{}'::jsonb))
      from sprachraum_private.heads h where h.owner=p_owner
  ),'{"version":0,"epoch":null,"parts":{}}'::jsonb);
end
$pull$;

-- Compare-and-swap on the owner row serializes all writers. JSON null is a tombstone.
create or replace function public.sprachraum_push(
 p_owner uuid, p_expected bigint, p_epoch uuid, p_device uuid, p_operation uuid, p_parts jsonb
) returns bigint language plpgsql volatile security invoker set search_path = ''
as $push$
declare current_version bigint;
        receipt bigint;
begin
  if auth.uid() is null or auth.uid() is distinct from p_owner then
    raise insufficient_privilege;
  end if;
  if p_expected is null or p_expected<0 or p_epoch is null or p_device is null or p_operation is null
     or jsonb_typeof(p_parts) is distinct from 'object' or p_parts='{}'::jsonb then
    raise invalid_parameter_value;
  end if;
  if p_expected=0 then
    if jsonb_typeof(p_parts->'book') is distinct from 'object' then raise invalid_parameter_value; end if;
    insert into sprachraum_private.heads(owner,epoch) values(p_owner,p_epoch) on conflict do nothing;
  end if;
  select version into current_version from sprachraum_private.heads where owner=p_owner for update;
  if not found then return 0; end if;
  select version into receipt from sprachraum_private.receipts
    where owner=p_owner and device=p_device and operation=p_operation;
  if found then return receipt; end if;
  if current_version<>p_expected then return 0; end if;
  current_version:=current_version+1;
  insert into sprachraum_private.parts(owner,name,version,payload)
    select p_owner,key,current_version,value from jsonb_each(p_parts)
    on conflict(owner,name) do update set version=excluded.version,payload=excluded.payload;
  update sprachraum_private.heads set version=current_version,epoch=p_epoch where owner=p_owner;
  insert into sprachraum_private.receipts(owner,device,operation,version)
    values(p_owner,p_device,p_operation,current_version)
    on conflict(owner,device) do update set operation=excluded.operation,version=excluded.version;
  return current_version;
end
$push$;
revoke execute on function public.sprachraum_pull(uuid,bigint) from public, anon;
revoke execute on function public.sprachraum_push(uuid,bigint,uuid,uuid,uuid,jsonb) from public, anon;
grant execute on function public.sprachraum_pull(uuid,bigint) to authenticated;
grant execute on function public.sprachraum_push(uuid,bigint,uuid,uuid,uuid,jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
