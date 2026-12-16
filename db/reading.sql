begin;
create table if not exists barbew_private.readings(
 key text primary key, v int not null default 1, draft jsonb not null, published jsonb,
 updated timestamptz not null default now());
alter table barbew_private.readings enable row level security;
revoke all on barbew_private.readings from public,anon,authenticated;
create or replace function public.barb_reading(op text,token text,arg jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 h bytea:=sha256(convert_to(token,'UTF8'));
 admin_ok boolean:=coalesce(h=decode('d18812d9f72ffab989d22d0550d92388202fad8edebfa4cf89b3f3fdb95bce28','hex'),false);
 k text:=arg->>'key'; a jsonb:=arg->'story'; oldrow barbew_private.readings;
begin
 if op='readingList' then
 if not admin_ok and not exists(select 1 from barbew_private.players p join barbew_private.members m on m.player=p.id where p.secret=h and m.ready and m.active) then return null; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('key',r.key,'published',r.published) order by r.key) from barbew_private.readings r where r.published is not null),'[]');
 end if;
 if not admin_ok then return null;end if;
 if op='readingAdmin' then return coalesce((select jsonb_agg(r order by updated desc) from barbew_private.readings r),'[]');end if;
 if op<>'readingSave' or k is null or k !~ '^[a-z0-9-]{2,50}$' or a is null or octet_length(a::text)>45000 then return null;end if;
 perform pg_advisory_xact_lock(7042,hashtext(k));
 select * into oldrow from barbew_private.readings where key=k;
 if coalesce(oldrow.v,0) is distinct from (arg->>'v')::int then return jsonb_build_object('conflict',true);end if;
 insert into barbew_private.readings(key,draft,published) values(k,a,case when arg->>'live'='true' then a end)
 on conflict(key) do update set draft=excluded.draft,published=coalesce(excluded.published,barbew_private.readings.published),v=barbew_private.readings.v+1,updated=now();
 insert into barbew_private.history(actor,action,detail) values('Admin',op,jsonb_build_object('key',k,'title',a->>'title','live',arg->'live','v',coalesce(oldrow.v,0)+1));
 return jsonb_build_object('v',coalesce(oldrow.v,0)+1);
end $$;
revoke all on function public.barb_reading(text,text,jsonb) from public,authenticated;
grant execute on function public.barb_reading(text,text,jsonb) to anon;
notify pgrst,'reload schema';
commit;
