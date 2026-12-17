begin;
create or replace function public.barb_monthly_time(op text, token text, arg jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  roster jsonb := public.barb_member_time('attendance',token,'{}'::jsonb);
  start_day date;
  visits jsonb;
begin
  if op is distinct from 'monthly' or roster is null then return null; end if;
  start_day := (coalesce(arg->>'month',left(roster->>'day',7))||'-01')::date;
  select jsonb_object_agg(login, days) into visits from (
    select m.login, jsonb_agg(extract(day from v.school_day)::int order by v.school_day) as days
    from barbew_private.members m join barbew_private.wat_visits v on m.player=v.player
    where m.active and not m.staff and m.room='ป.6' and m.yr='2569'
      and v.school_day>=start_day and v.school_day<start_day+interval '1 month'
      and v.school_day<=(roster->>'day')::date
    group by m.login
  ) records;
  return roster || jsonb_build_object('month',to_char(start_day,'YYYY-MM'),'visits',coalesce(visits,'{}'::jsonb));
end $$;
revoke all on function public.barb_monthly_time(text,text,jsonb) from public;
grant execute on function public.barb_monthly_time(text,text,jsonb) to anon;
commit;
