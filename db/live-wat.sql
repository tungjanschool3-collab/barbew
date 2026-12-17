begin;
create or replace function public.barb_live_wat(op text, token text, arg jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare roster jsonb; result jsonb;
begin
  if op is distinct from 'liveWat' then return null; end if;
  roster := public.barb_member_time('attendance',token,'{}'::jsonb);
  if roster is null then return null; end if;
  select jsonb_agg(jsonb_build_object('login',m.login,'name',student->>'name','id',b.id,'updated',b.updated,'ver',b.ver,
    'item',case when (arg->'seen'->>m.login) is distinct from (b.id::text || ':' || b.ver::text)
      then (b.body->'items'->(case when b.body->>'focusItem' ~ '^[0-9]{1,3}$' then (b.body->>'focusItem')::int else 0 end)) - 'options' - 'image' end) order by m.login)
  into result from jsonb_array_elements(roster->'students') student
  join barbew_private.members m on m.login=student->>'login'
  left join lateral (select id,updated,ver,body from barbew_private.books where owner_id=m.player and kind='wat' order by updated desc,id limit 1) b on true
  where m.active and not m.staff and m.login ~ '^p060[1-9]$';
  return coalesce(result,'[]'::jsonb);
end $$;
revoke all on function public.barb_live_wat(text,text,jsonb) from public;
grant execute on function public.barb_live_wat(text,text,jsonb) to anon;
commit;
