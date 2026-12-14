do $m$
declare d text; n text;
begin
select pg_get_functiondef('private.mm_profile(bigint)'::regprocedure) into d;
n:=replace(d,'''doctorado'',i.doctorado,''laboral''','''doctorado'',i.doctorado,''titulo_obtenido'',i.titulo_obtenido,''area_desempeno'',i.area_desempeno,''formacion_complementaria'',i.formacion_complementaria,''estudios_en_curso'',i.estudios_en_curso,''academico_confirmado'',i.academico_confirmado,''profile_slug'',i.profile_slug,''laboral''');
if n=d then raise exception 'profile anchor';end if;execute n;
end $m$;