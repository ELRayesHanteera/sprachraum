-- Run only on the disposable cluster initialized by tools/test-db.mjs.
create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as
$$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth to authenticated;
insert into auth.users values ('00000000-0000-4000-a000-000000000001'), ('00000000-0000-4000-a000-000000000002');
\ir ../supabase/migrations/202612190001_study_sync.sql
do $$
begin
  assert not has_function_privilege('anon','public.sprachraum_pull(uuid,bigint)','execute');
  assert not has_function_privilege('anon','public.sprachraum_push(uuid,bigint,uuid,uuid,uuid,jsonb)','execute');
end $$;
set role authenticated;
do $$
declare
 a uuid:='00000000-0000-4000-a000-000000000001';
 b uuid:='00000000-0000-4000-a000-000000000002';
 device uuid:=gen_random_uuid();
 operation uuid:=gen_random_uuid();
 epoch uuid:=gen_random_uuid();
 v bigint;
begin
 perform set_config('request.jwt.claim.sub',a::text,true);
 assert public.sprachraum_pull(a,0)->>'version'='0';
 v:=public.sprachraum_push(a,0,epoch,device,operation,'{"book":{"session":1},"memory.2":{"time":1}}');
 assert v=1;
 assert public.sprachraum_push(a,0,epoch,gen_random_uuid(),gen_random_uuid(),'{"book":{}}')=0;
 assert public.sprachraum_push(a,1,epoch,gen_random_uuid(),gen_random_uuid(),'{"memory.2":null}')=2;
 assert public.sprachraum_push(a,0,epoch,device,operation,'{"book":{}}')=1;
 assert public.sprachraum_pull(a,1)->'parts'='{"memory.2":null}'::jsonb;
 assert public.sprachraum_pull(a,2)->'parts'='{}'::jsonb;
 begin
   perform public.sprachraum_push(a,2,epoch,device,gen_random_uuid(),'{"":42}');
   raise exception 'invalid update accepted';
 exception when check_violation then null;
 end;
 assert public.sprachraum_pull(a,0)->>'version'='2';
 perform set_config('request.jwt.claim.sub',b::text,true);
 assert (select count(*) from sprachraum_private.parts)=0;
 assert public.sprachraum_pull(b,0)->>'version'='0';
 begin
  perform public.sprachraum_pull(a,0);
  raise exception 'cross-user read succeeded';
 exception when insufficient_privilege then null;
 end;
 begin
  perform public.sprachraum_push(a,2,epoch,device,operation,'{"book":{}}');
  raise exception 'cross-user write succeeded';
 exception when insufficient_privilege then null;
 end;
 begin
  insert into sprachraum_private.parts values(a,'x',3,'{}');
  raise exception 'cross-user insert succeeded';
 exception when insufficient_privilege then null;
 end;
end $$;
