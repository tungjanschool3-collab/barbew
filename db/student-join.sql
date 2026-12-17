begin;
create or replace function public.barb_student_join(op text,token text,arg jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 k uuid;
 username text:=lower(trim(arg->>'login'));
 nm text:=trim(arg->>'name');
 grade text:=trim(arg->>'room');
 school text:=trim(arg->>'school');
 seatno text:=trim(arg->>'seat');
 cohort text;
 yr text:=to_char((now() at time zone 'Asia/Bangkok') - interval '4 months','YYYY');
begin
 if op='status' then return jsonb_build_object('ready',true);end if;
 if op is distinct from 'signup' or token is null or token !~ '^[a-f0-9]{32}$'
 or coalesce(username,'') !~ '^[a-z0-9._-]{3,32}$' or username in ('admin','administrator')
 or coalesce(length(nm),0) not between 1 and 50 or coalesce(length(grade),0) not between 1 and 15
 or coalesce(length(school),0) not between 1 and 100 or coalesce(seatno,'') !~ '^[1-9][0-9]{0,2}$'
 or (nm||grade||school) ~ '[[:cntrl:]]' then return null; end if;
 yr:=(yr::int+543)::text;
 cohort:=case when regexp_replace(school,'^โรงเรียน','')='วัดทุ่งจาน' then grade else grade||' · '||school end;
 insert into barbew_private.players(secret,profile)
 values(sha256(convert_to(token,'UTF8')),jsonb_build_object('name',nm,'grade',grade,'school',school,'studentId',username,'seat',seatno))
 returning id into k;
 insert into barbew_private.members(player,login,room,yr,seat,staff,active,ready)
 values(k,username,cohort,yr,seatno,false,true,true);
 return jsonb_build_object('ok',true);
exception when unique_violation then return jsonb_build_object('duplicate',true);
end $$;
revoke all on function public.barb_student_join(text,text,jsonb) from public;
grant execute on function public.barb_student_join(text,text,jsonb) to anon;
do $$
declare
 token text:=replace(gen_random_uuid()::text,'-','');
 info jsonb:=jsonb_build_object('login','qa'||substr(token,1,18),'name','QA rollback','school','QA'||substr(token,1,10),'room','TEST','seat','1','staff',true);
 res jsonb;
begin
 begin
 if public.barb_student_join('signup',token,info)->>'ok' is distinct from 'true' then raise exception 'signup failed';end if;
 res:=public.barbew_club('me',token,'{}');
 if res->>'staff' is distinct from 'false' or res->>'login' is distinct from info->>'login' then raise exception 'login failed';end if;
 if public.barb_student_join('signup',token,info)->>'duplicate' is distinct from 'true' then raise exception 'duplicate check failed';end if;
 raise exception using errcode='ZB001',message='rollback test only';
 exception when sqlstate 'ZB001' then null;end;
 if exists(select 1 from barbew_private.members where login=info->>'login') then raise exception 'test not rolled back';end if;
end $$;
notify pgrst,'reload schema';
commit;
select 'BarBew student signup ready, test rolled back' as status;
