do $migration$
declare definition text; updated text;
begin
 select pg_get_functiondef('public.verificar_credencial_internacional(text,text)'::regprocedure) into definition;
 if position('''profile_slug'', i.profile_slug' in definition)>0 then return; end if;
 updated:=replace(definition,'''public_id'', i.public_id,','''public_id'', i.public_id, ''profile_slug'', i.profile_slug,');
 if updated=definition then raise exception 'Unexpected verifier definition';end if;
 execute updated;
end $migration$;