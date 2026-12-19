create or replace function public.barb_delete_match(op text,token text,arg jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
declare w jsonb;
begin
 if op is distinct from 'teamDelete' then return false; end if;
 w:=public.barbew_club('me',token,'{}'::jsonb);
 if (w->>'staff') is distinct from 'true' then return false; end if;
 delete from barbew_private.books b using barbew_private.members m
 where m.player=b.owner_id and m.login=w->>'login' and m.active and m.staff
 and b.id=(arg->>'id')::uuid and b.ver=(arg->>'ver')::int
 and b.kind='bar' and b.sent is null and b.review is null and b.parent is null
 and b.body->>'tool'='teamShow' and b.title='[TeamShow] match-'||(arg->>'match')
 and (arg->>'match')::uuid::text=b.body#>>'{data,id}'
 and b.body#>'{data,idTime}'=arg->'idTime'
 and not exists(select from barbew_private.books c where c.parent=b.id);
 return found;
end $$;
revoke all on function public.barb_delete_match(text,text,jsonb) from public,authenticated;
grant execute on function public.barb_delete_match(text,text,jsonb) to anon;
