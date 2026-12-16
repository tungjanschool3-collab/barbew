begin;
create table barbew_private.members(
 player uuid primary key references barbew_private.players(id), login text unique not null,
 room text not null, yr text not null, seat text not null, staff boolean not null default false,
 active boolean not null default true, ready boolean not null default false, unique(yr,room,seat));
create table barbew_private.books(
 id uuid primary key, owner_id uuid not null references barbew_private.players(id), kind text not null,
 title text not null, body jsonb not null, ver int default 1, updated timestamptz default now(),
 sent timestamptz, review jsonb, parent uuid);
create index on barbew_private.books(owner_id,updated);
create table barbew_private.exams(stage int primary key check(stage between 1 and 20),content jsonb, draft jsonb, v int default 0, updated timestamptz default now());
create table barbew_private.history(event_id uuid primary key default gen_random_uuid(), actor text, action text, detail jsonb, at_time timestamptz default now());
alter table barbew_private.members enable row level security;
alter table barbew_private.books enable row level security;
alter table barbew_private.exams enable row level security;
alter table barbew_private.history enable row level security;
revoke all on barbew_private.members,barbew_private.books,barbew_private.exams,barbew_private.history from public,anon,authenticated;
create function barbew_private.archive_wat() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.secret is distinct from old.secret then update barbew_private.members set ready=false where player=new.id;end if;
 if new.progress is distinct from old.progress and new.progress->>'batch' ~ '^[a-f0-9-]{36}$' then
 insert into barbew_private.books(id,owner_id,kind,title,body) values((new.progress->>'batch')::uuid,new.id,'wat',case when new.progress->>'d'='0' then 'จำนวนนับ' else 'ทศนิยม' end||' • '||coalesce(new.progress->'items'->0->>'id','ชุดฝึก'),new.progress)
 on conflict(id) do update set body=excluded.body,updated=now(),ver=barbew_private.books.ver+1 where barbew_private.books.owner_id=new.id and barbew_private.books.kind='wat';
 end if;return new;
end $$;
create trigger archive_wat after update of progress,secret on barbew_private.players for each row execute function barbew_private.archive_wat();
create or replace function barbew_private.archive_paper() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into barbew_private.books(id,owner_id,kind,title,body,sent) values(gen_random_uuid(),new.player,'paper','ใบงาน • '||new.question,jsonb_build_object('item',to_jsonb(new)->'work','profile',(select profile from barbew_private.players where id=new.player)),now());
 return new;
end $$;
create trigger archive_paper after insert on barbew_private.papers for each row execute function barbew_private.archive_paper();
create or replace function public.barbew_club(op text,token text,arg jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 h bytea:=sha256(convert_to(token,'UTF8'));
 admin_ok boolean:=coalesce(h=decode('d18812d9f72ffab989d22d0550d92388202fad8edebfa4cf89b3f3fdb95bce28','hex'),false);
 m barbew_private.members; u barbew_private.players; b barbew_private.books; r jsonb; a jsonb; k uuid; fresh text; s int; t boolean; x jsonb; own uuid; grade int; num int; v int; scope text; sy text;
begin
 if arg is null or octet_length(arg::text)>4100000 then return null;end if;
 select * into u from barbew_private.players where secret=h;
 select * into m from barbew_private.members where player=u.id and active;
 if op='activate' then
 if m.player is null or m.ready or m.login is distinct from arg->>'login' or coalesce(arg->>'next','') !~ '^[a-f0-9]{32}$' then return null;end if;
 update barbew_private.players set secret=sha256(convert_to(arg->>'next','UTF8')),key_version=key_version+1 where id=u.id and secret=h;
 if not found then return null;end if;
 update barbew_private.members set ready=true where player=u.id;
 return jsonb_build_object('ok',true);
 end if;
 if not admin_ok and (m.player is null or not m.ready) then return null;end if;
 t:=admin_ok or coalesce(m.staff,false);
 scope:=m.room; sy:=m.yr;
 if op='me' then return jsonb_build_object('login',m.login,'profile',u.profile,'staff',m.staff,'room',scope,'yr',sy);end if;
 if op='roster2' and t then
 select jsonb_agg(z) into r from (select p.id,p.profile,j.login,j.room,j.yr,j.seat,j.staff,j.active,j.ready,p.key_version from barbew_private.players p left join barbew_private.members j on j.player=p.id where admin_ok or (j.room=scope and j.yr=sy and not j.staff) order by j.yr,j.room,j.seat,p.id) z;
 return coalesce(r,'[]');
 end if;
 if op='register' and t then
 r:='[]';
 for a in select * from jsonb_array_elements(arg->'rows') loop
 if not admin_ok and ((a->>'room') is distinct from scope or (a->>'yr') is distinct from sy or a->>'staff'='true' or a->>'id' is not null) then raise exception 'room'; end if;
 if coalesce(a->>'login','') !~ '^[a-z0-9._-]{3,32}$' or coalesce(length(trim(a->>'name')),0) not between 1 and 50 or coalesce(length(trim(a->>'room')),0) not between 1 and 15 or coalesce(length(a->>'yr'),0)<>4 or coalesce(length(a->>'seat'),0) not between 1 and 15 then raise exception 'invalid';end if;
 fresh:=replace(gen_random_uuid()::text,'-','');
 if a->>'id' is null then
 insert into barbew_private.players(secret,profile) values(sha256(convert_to(fresh,'UTF8')),jsonb_build_object('name',a->>'name','grade',a->>'room')) returning id into k;
 else
 update barbew_private.players set secret=sha256(convert_to(fresh,'UTF8')),key_version=key_version+1 where id=(a->>'id')::uuid and profile->>'name'=a->>'name' returning id into k;
 end if;
 insert into barbew_private.members(player,login,room,yr,seat,staff) values(k,a->>'login',a->>'room',a->>'yr',a->>'seat',admin_ok and coalesce(a->>'staff'='true',false));
 r:=r||jsonb_build_array(jsonb_build_object('login',a->>'login','code',fresh,'name',a->>'name','id',k));
 end loop;
 insert into barbew_private.history(actor,action,detail) values(coalesce(m.login,'Admin'),op,jsonb_build_object('count',jsonb_array_length(r)));
 return r;end if;
 if op='manage' and t then
 k:=(arg->>'id')::uuid;
 select * into m from barbew_private.members where player=k and (admin_ok or (room=scope and yr=sy and not staff)) for update;
 if not found then return null; end if;
 if arg->>'mode'='move' and admin_ok then
 update barbew_private.members set room=arg->>'room',yr=arg->>'yr',seat=arg->>'seat' where player=k;
 update barbew_private.players set profile=jsonb_set(profile,'{grade}',arg->'room') where id=k;
 elsif arg->>'mode' in ('reset','disable') then
 fresh:=replace(gen_random_uuid()::text,'-','');
 update barbew_private.players set secret=sha256(convert_to(fresh,'UTF8')),key_version=key_version+1 where id=k and key_version=(arg->>'version')::int;
 if not found then return jsonb_build_object('conflict',true);end if;
 update barbew_private.members set active=(arg->>'mode'='reset') where player=k;
 else return null;end if;
 insert into barbew_private.history(actor,action,detail) values(coalesce(u.id::text,'Admin'),arg->>'mode',jsonb_build_object('player',k));
 return jsonb_build_object('ok',true,'code',case when arg->>'mode'='reset' then fresh end);end if;
 if op='books' then
 select jsonb_agg(z) into r from (select d.id,d.kind,d.title,d.updated,d.sent,d.review,d.ver,d.parent,d.owner_id,p.profile,j.login,j.room,j.yr,j.seat,case when d.kind='paper' then ((d.body->'item')-'model'-'image'-'options')||jsonb_build_object('hasBar',jsonb_path_exists(d.body,'$.item.model.blocks[*].value[*] ? (@.type == "bar")')) end as grading,d.body->>'score' as score,d.body->>'stage' as stage,d.body->>'passed' as passed,d.body->>'step' as step,case when d.kind='wat' then (not exists(select from jsonb_array_elements(d.body->'items') j where coalesce(j->>'done','false')<>'true'))::text else d.body->>'finished' end as finished from barbew_private.books d join barbew_private.players p on p.id=d.owner_id left join barbew_private.members j on j.player=p.id where (d.owner_id=u.id or (t and (admin_ok or (j.room=scope and j.yr=sy and not j.staff)))) order by d.updated desc,d.id limit 200 offset greatest(0,(arg->>'offset')::int)) z;
 return coalesce(r,'[]');end if;
 if op in ('read','write','mark','pick','retry','resume') then
 k:=(arg->>'id')::uuid;
 select * into b from barbew_private.books where id=k for update;
 if b.id is not null and b.owner_id is distinct from u.id and not (t and (admin_ok or exists(select 1 from barbew_private.members where player=b.owner_id and room=scope and yr=sy and not staff))) then return null;end if;
 if op='read' then
 if b.id is null then return null;end if;
 if b.kind='game' and not t and b.sent is null then
 select jsonb_agg(case when ord<=jsonb_array_length(b.body->'answers') then q else (q-'correct'-'why')||jsonb_build_object('size',jsonb_array_length(q->'correct')) end order by ord) into r from jsonb_array_elements(b.body->'qs') with ordinality l(q,ord);
 b.body:=jsonb_set(b.body,'{qs}',r);
 end if;
 return to_jsonb(b);
 end if;
 if op='resume' and b.kind='wat' and b.owner_id=u.id then
 update barbew_private.players set progress=b.body,rev=rev+1,saved=now() where id=u.id and rev=(arg->>'rev')::int;
 if not found then return jsonb_build_object('conflict',true);end if;
 return jsonb_build_object('ok',true);end if;
 if op='mark' and t and b.sent is not null and b.kind in ('thai','bar','wat') then
 update barbew_private.books set review=arg->'review',ver=ver+1 where id=k and ver=(arg->>'ver')::int;
 if not found then return jsonb_build_object('conflict',true);end if;
 insert into barbew_private.history(actor,action,detail) values(coalesce(m.login,'Admin'),op,jsonb_build_object('id',k));return jsonb_build_object('ok',true);end if;
 if op='write' and u.id is not null and arg->>'kind' in ('thai','bar') then
 if b.id is null and arg->>'ver'='0' then
 insert into barbew_private.books(id,owner_id,kind,title,body,parent,sent) values(k,u.id,arg->>'kind',left(arg->>'title',120),arg->'body',(arg->>'parent')::uuid,case when arg->>'send'='true' then now() end);
 elsif b.owner_id=u.id and b.kind=arg->>'kind' and b.sent is null and b.ver=(arg->>'ver')::int then
 update barbew_private.books set title=left(arg->>'title',120),body=arg->'body',ver=ver+1,updated=now(),sent=case when arg->>'send'='true' then now() end where id=k;
 else return jsonb_build_object('conflict',true);end if;
 return jsonb_build_object('ver',coalesce(b.ver,0)+1);
 end if;
 end if;
 if op='audit' and admin_ok then return coalesce((select jsonb_agg(z) from (select * from barbew_private.history order by at_time desc limit 100) z),'[]');end if;
 if op='edit' and admin_ok then return coalesce((select jsonb_agg(z) from barbew_private.exams z),'[]');end if;
 if op='publish' and admin_ok then
 s:=(arg->>'stage')::int;
 perform pg_advisory_xact_lock(702043,s);
 select * into x from (select to_jsonb(e) from barbew_private.exams e where stage=s) q;
 if coalesce((x->>'v')::int,0) is distinct from (arg->>'v')::int then return jsonb_build_object('conflict',true);end if;
 a:=arg->'data';
 if arg->>'live'='true' and jsonb_array_length(a->'qs')<10 then return null; end if;
 insert into barbew_private.exams(stage,content,draft,v) values(s,case when arg->>'live'='true' then a end,a,1)
 on conflict(stage) do update set draft=a,content=coalesce(excluded.content,barbew_private.exams.content),v=barbew_private.exams.v+1,updated=now();
 insert into barbew_private.history(actor,action,detail) values('Admin',op,arg);
 return jsonb_build_object('ok',true);end if;
 if op='map' then return coalesce((select jsonb_agg(jsonb_build_object('stage',stage,'title',content->>'title','need',content->'need')) from barbew_private.exams where content is not null),'[]');end if;
 if op='begin' and u.id is not null then
 s:=(arg->>'stage')::int;
 if s not in (1,11) and not exists(select 1 from barbew_private.books where owner_id=u.id and kind='game' and body->>'stage'=(s-1)::text and body->>'passed'='true') then return null; end if;
 perform pg_advisory_xact_lock(hashtext(u.id::text),s);
 select id into k from barbew_private.books where owner_id=u.id and kind='game' and sent is null and body->>'stage'=s::text limit 1;
 if found then return jsonb_build_object('id',k);end if;
 select content into x from barbew_private.exams where stage=s;
 if x is null then return null;end if;
 select jsonb_agg(q) into a from (select jsonb_set(z,'{options}',(select jsonb_agg(opt order by random()) from jsonb_array_elements(z->'options') opt)) q from jsonb_array_elements(x->'qs') z order by random() limit 10) f;
 k:=gen_random_uuid();
 insert into barbew_private.books(id,owner_id,kind,title,body) values(k,u.id,'game',x->>'title',jsonb_build_object('stage',s,'need',x->'need','qs',a,'answers','[]'::jsonb,'score',0));
 return jsonb_build_object('id',k);end if;
 if op='pick' and b.kind='game' and b.owner_id=u.id and b.sent is null then
 num:=jsonb_array_length(b.body->'answers');
 if num is distinct from (arg->>'n')::int then return jsonb_build_object('conflict',true);end if;
 x:=b.body->'qs'->num;
 if jsonb_typeof(arg->'choice') is distinct from 'array' or jsonb_array_length(arg->'choice')<>jsonb_array_length(x->'correct') then return null;end if;
 t:=case when x->>'mode'='set' then ((arg->'choice') @> (x->'correct') and (x->'correct') @> (arg->'choice')) else arg->'choice'=x->'correct' end;
 grade:=(b.body->>'score')::int+t::int;
 a:=jsonb_build_object('choice',arg->'choice','ok',t);
 r:=b.body||jsonb_build_object('score',grade,'answers',(b.body->'answers')||jsonb_build_array(a),'passed',num=9 and grade>=(b.body->>'need')::int);
 update barbew_private.books set body=r,updated=now(),ver=ver+1,sent=case when num=9 then now() end where id=k;
 return a||jsonb_build_object('correct',x->'correct','why',x->'why','score',grade);end if;
 return null;
end $$;
revoke all on function public.barbew_club(text,text,jsonb) from public,authenticated;
grant execute on function public.barbew_club(text,text,jsonb) to anon;
notify pgrst,'reload schema';
commit;
