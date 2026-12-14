create or replace function public.directory_cv_metadata_v1(p_token uuid) returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('name',concat_ws(' ',i.nombres,i.apellidos),'profession',i.carrera,'photo',i.foto_url,'source',c.source,'updated_at',c.updated_at,'profile_slug',i.profile_slug)
 from directory_cv_private.cv c join public.integrantes i on i.id=c.member_id
 where c.public_token=p_token and c.published and c.consent_at is not null
$$;
revoke all on function public.directory_cv_metadata_v1(uuid) from public,anon,authenticated;
grant execute on function public.directory_cv_metadata_v1(uuid) to service_role;