-- Expand the existing game bank without rewriting attempts or replacing unrelated RPC logic.
do $migration$
declare
  fn text := pg_get_functiondef('public.barbew_club(text,text,jsonb)'::regprocedure);
begin
  if position('if s>1 and not exists' in fn)>0 then
    execute replace(fn,'if s>1 and not exists','if s not in (1,11) and not exists');
  elsif position('if s not in (1,11) and not exists' in fn)=0 then
    raise exception 'Unexpected stage lock definition';
  end if;
  alter table barbew_private.exams drop constraint if exists exams_stage_check;
  alter table barbew_private.exams add constraint exams_stage_check check(stage between 1 and 20);
end $migration$;
