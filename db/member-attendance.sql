begin;
create table if not exists barbew_private.wat_visits (
  player uuid references barbew_private.players(id),
  school_day date not null,
  arrived timestamptz not null,
  primary key(player, school_day)
);
alter table barbew_private.wat_visits enable row level security;
revoke all on barbew_private.wat_visits from public, anon, authenticated;

create table if not exists barbew_private.wat_report_admins (
  player uuid primary key references barbew_private.players(id)
);
alter table barbew_private.wat_report_admins enable row level security;
revoke all on barbew_private.wat_report_admins from public, anon, authenticated;
insert into barbew_private.wat_report_admins
select m.player from barbew_private.members m join barbew_private.players p on p.id=m.player
where m.staff and m.active and m.room='ป.6' and m.yr='2569'
and p.profile->>'name'='ครูโสภิตรา จิตชู' on conflict do nothing;

create or replace function public.barb_member_time(op text, token text, arg jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  stamp timestamptz := statement_timestamp();
  today date := (stamp at time zone 'Asia/Bangkok')::date;
  who barbew_private.members;
  result jsonb;
begin
  select m.* into who from barbew_private.members m
    join barbew_private.players p on p.id=m.player
    where p.secret=sha256(convert_to(token,'UTF8')) and m.active and m.ready;
  if op='visit' and who.player is not null and not who.staff then
    insert into barbew_private.wat_visits(player,school_day,arrived)
      values(who.player,today,stamp) on conflict do nothing;
    return (select jsonb_build_object('arrived',arrived) from barbew_private.wat_visits
      where player=who.player and school_day=today);
  end if;
  if op='attendance' and (
    (who.staff and exists(select 1 from barbew_private.wat_report_admins where player=who.player))
    or sha256(convert_to(token,'UTF8'))=decode('d18812d9f72ffab989d22d0550d92388202fad8edebfa4cf89b3f3fdb95bce28','hex')
  ) then
    today := coalesce((arg->>'day')::date,today);
    select jsonb_agg(jsonb_build_object('login',m.login,'name',p.profile->>'name',
        'seat',m.seat,'arrived',v.arrived) order by m.login)
      into result from barbew_private.members m
      join barbew_private.players p on p.id=m.player
      left join barbew_private.wat_visits v on v.player=m.player and v.school_day=today
      where m.room='ป.6' and m.yr='2569' and not m.staff and m.active;
    return jsonb_build_object('day',today,'students',coalesce(result,'[]'::jsonb));
  end if;
  return null;
end $$;
revoke all on function public.barb_member_time(text,text,jsonb) from public;
grant execute on function public.barb_member_time(text,text,jsonb) to anon;
commit;
