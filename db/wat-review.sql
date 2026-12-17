do $migration$
declare
  source text := pg_get_functiondef('public.barbew_club(text,text,jsonb)'::regprocedure);
  old_rule text := $rule$if op='mark' and t and b.sent is not null and b.kind in ('thai','bar','wat') then$rule$;
  new_rule text := $rule$if op='mark' and t and (b.kind='wat' or (b.sent is not null and b.kind in ('thai','bar','paper'))) then$rule$;
begin
  if strpos(source,new_rule)>0 then return; end if;
  if strpos(source,old_rule)=0 then raise exception 'Unexpected grading rule'; end if;
  execute replace(source,old_rule,new_rule);
end $migration$;
