
create schema if not exists profile_visibility_private;
revoke all on schema profile_visibility_private from public,anon,authenticated;
create table profile_visibility_private.likes(
 target_id bigint not null references public.integrantes(id) on delete cascade,
 actor_id bigint not null references public.integrantes(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(target_id,actor_id), check(target_id<>actor_id)
);
create table profile_visibility_private.events(
 target_id bigint not null references public.integrantes(id) on delete cascade,
 kind text not null check(kind in ('visit','cv','share')),
 day date not null,
 visitor_hash text not null,
 primary key(target_id,kind,day,visitor_hash)
);
create index visibility_event_visitor_day on profile_visibility_private.events(day,visitor_hash);
alter table profile_visibility_private.likes enable row level security;
alter table profile_visibility_private.events enable row level security;
revoke all on all tables in schema profile_visibility_private from public,anon,authenticated;
create function public.profile_likes_v1(p_slug text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('likes',(select count(*) from profile_visibility_private.likes l where l.target_id=i.id)) from public.integrantes i where i.profile_slug=p_slug
$$;
create function public.profile_visibility_event_v1(p_slug text,p_kind text,p_visitor uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare tid bigint; d date:=(now() at time zone 'UTC')::date; h text; ua text;
begin
 if p_kind is null or p_kind not in ('visit','cv','share') or p_visitor is null or p_slug is null or length(p_slug)>134 then return false; end if;
 ua:=lower(coalesce(nullif(current_setting('request.headers',true),'')::jsonb->>'user-agent',''));
 if ua='' or ua ~ '(bot|crawler|spider|headless|curl|wget|python-requests|facebookexternalhit)' then return false;end if;
 select id into tid from public.integrantes where profile_slug=p_slug;
 if tid is null then return false;end if;
 if p_kind='cv' and not exists(select 1 from directory_cv_private.cv where member_id=tid and published and consent_at is not null) then return false;end if;
 h:=md5(p_visitor::text||':'||d::text);
 perform pg_advisory_xact_lock(hashtextextended('visibility:'||h,0));
 if (select count(*) from profile_visibility_private.events where day=d and visitor_hash=h)>=100 then return false;end if;
 insert into profile_visibility_private.events(target_id,kind,day,visitor_hash) values(tid,p_kind,d,h) on conflict do nothing;
 return found;
end $$;
create function public.profile_reaction_v1(p_slug text,p_liked boolean default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare aid bigint:=private.mm_require_integrante();tid bigint; nm text; prof text; current_liked boolean;
begin
 select i.id,concat_ws(' ',i.nombres,i.apellidos),i.carrera into tid,nm,prof from public.integrantes i where i.profile_slug=p_slug;
 if tid is null then return null;end if;
 if p_liked is not null then
  if aid=tid then raise exception 'self_reaction_not_allowed' using errcode='22023';end if;
  if p_liked then insert into profile_visibility_private.likes(target_id,actor_id) values(tid,aid) on conflict do nothing;
  else delete from profile_visibility_private.likes where target_id=tid and actor_id=aid;end if;
 end if;
 select exists(select 1 from profile_visibility_private.likes where target_id=tid and actor_id=aid) into current_liked;
 return jsonb_build_object('slug',p_slug,'name',nm,'profession',prof,'own',aid=tid,'liked',current_liked,'likes',(select count(*) from profile_visibility_private.likes where target_id=tid));
end $$;
create function public.profile_visibility_own_v1() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare aid bigint:=private.mm_require_integrante();
begin
 return jsonb_build_object('likes',(select count(*) from profile_visibility_private.likes where target_id=aid),'visits',(select count(*) from profile_visibility_private.events where target_id=aid and kind='visit'),'cv',(select count(*) from profile_visibility_private.events where target_id=aid and kind='cv'),'shares',(select count(*) from profile_visibility_private.events where target_id=aid and kind='share'));
end $$;
revoke all on function public.profile_likes_v1(text),public.profile_visibility_event_v1(text,text,uuid),public.profile_reaction_v1(text,boolean),public.profile_visibility_own_v1() from public,anon,authenticated;
grant execute on function public.profile_likes_v1(text),public.profile_visibility_event_v1(text,text,uuid) to anon,authenticated;
grant execute on function public.profile_reaction_v1(text,boolean),public.profile_visibility_own_v1() to authenticated;
