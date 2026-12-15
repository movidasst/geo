
create table profile_visibility_private.guest_likes (
 target_id bigint not null references public.integrantes(id) on delete cascade,
 browser_hash text not null check(length(browser_hash)=64),
 created_at timestamptz not null default now(),
 primary key(target_id,browser_hash)
);
create table profile_visibility_private.guest_limits (
 day date not null,
 scope text not null,
 n integer not null default 0 check(n>=0),
 primary key(day,scope)
);
alter table profile_visibility_private.guest_likes enable row level security;
alter table profile_visibility_private.guest_limits enable row level security;
revoke all on profile_visibility_private.guest_likes,profile_visibility_private.guest_limits from public,anon,authenticated;
create or replace function public.profile_likes_v1(p_slug text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('likes',(select count(*) from profile_visibility_private.likes l where l.target_id=i.id)+(select count(*) from profile_visibility_private.guest_likes g where g.target_id=i.id)) from public.integrantes i where i.profile_slug=p_slug
$$;
create function public.profile_guest_reaction_v1(p_slug text,p_browser uuid,p_liked boolean default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare tid bigint; h text; ua text; d date:=(now() at time zone 'UTC')::date; lk boolean; lim text; total bigint;
begin
 if p_slug is null or char_length(p_slug)>134 or p_browser is null then return null; end if;
 select id into tid from public.integrantes where profile_slug=p_slug;
 if tid is null then return null;end if;
 h:=encode(extensions.digest('movida-guest-v1:'||p_browser::text,'sha256'),'hex');
 if p_liked is not null then
  ua:=lower(coalesce(nullif(current_setting('request.headers',true),'')::jsonb->>'user-agent',''));
  if ua='' or ua ~ '(bot|crawler|spider|headless|curl|wget|python-requests|facebookexternalhit)' then raise exception 'automated_request' using errcode='22023';end if;
  perform pg_advisory_xact_lock(hashtextextended('movida-guest-reaction-v1',0));
  if p_liked then
   if not exists(select 1 from profile_visibility_private.guest_likes where target_id=tid and browser_hash=h) then
    if exists(select 1 from profile_visibility_private.guest_limits where day=d and ((scope='b:'||h and n>=40) or (scope='t:'||tid::text and n>=300) or (scope='global' and n>=5000))) then
     return jsonb_build_object('limited',true,'liked',false,'likes',(public.profile_likes_v1(p_slug)->>'likes')::bigint);
    end if;
    insert into profile_visibility_private.guest_likes(target_id,browser_hash) values(tid,h);
    foreach lim in array array['b:'||h,'t:'||tid::text,'global'] loop
     insert into profile_visibility_private.guest_limits(day,scope,n) values(d,lim,1)
     on conflict(day,scope) do update set n=profile_visibility_private.guest_limits.n+1;
    end loop;
    delete from profile_visibility_private.guest_limits where day<d-7;
   end if;
  else
   delete from profile_visibility_private.guest_likes where target_id=tid and browser_hash=h;
  end if;
 end if;
 select exists(select 1 from profile_visibility_private.guest_likes where target_id=tid and browser_hash=h) into lk;
 select (public.profile_likes_v1(p_slug)->>'likes')::bigint into total;
 return jsonb_build_object('liked',lk,'likes',total,'limited',false);
end $$;
create or replace function public.profile_reaction_v1(p_slug text,p_liked boolean default null) returns jsonb language plpgsql security definer set search_path='' as $$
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
 return jsonb_build_object('slug',p_slug,'name',nm,'profession',prof,'own',aid=tid,'liked',current_liked,'likes',(public.profile_likes_v1(p_slug)->>'likes')::bigint);
end $$;
create or replace function public.profile_visibility_own_v1() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare aid bigint:=private.mm_require_integrante(); members bigint; guests bigint;
begin
 select count(*) into members from profile_visibility_private.likes where target_id=aid;
 select count(*) into guests from profile_visibility_private.guest_likes where target_id=aid;
 return jsonb_build_object('likes',members+guests,'member_likes',members,'guest_likes',guests,'visits',(select count(*) from profile_visibility_private.events where target_id=aid and kind='visit'),'cv',(select count(*) from profile_visibility_private.events where target_id=aid and kind='cv'),'shares',(select count(*) from profile_visibility_private.events where target_id=aid and kind='share'));
end $$;
revoke all on function public.profile_guest_reaction_v1(text,uuid,boolean) from public,anon,authenticated;
grant execute on function public.profile_guest_reaction_v1(text,uuid,boolean) to anon,authenticated;
