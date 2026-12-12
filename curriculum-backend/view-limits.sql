
create table directory_cv_private.view_limits(
 bucket text primary key,
 window_at timestamptz not null default now(),
 hits integer not null default 0 check(hits>=0)
);
alter table directory_cv_private.view_limits enable row level security;
revoke all on directory_cv_private.view_limits from public,anon,authenticated;
grant select,insert,update,delete on directory_cv_private.view_limits to service_role;
create function public.directory_cv_open_v1(p_token uuid) returns jsonb language plpgsql set search_path='' as $$
declare item jsonb; n integer; bucket_key text;
begin
 item:=public.directory_cv_view_v1(p_token);
 if item is null then return null; end if;
 foreach bucket_key in array array['global','token:'||p_token::text] loop
  insert into directory_cv_private.view_limits(bucket,hits) values(bucket_key,1)
  on conflict(bucket) do update set
  hits=case when directory_cv_private.view_limits.window_at<now()-interval '1 minute' then 1 else directory_cv_private.view_limits.hits+1 end,
  window_at=case when directory_cv_private.view_limits.window_at<now()-interval '1 minute' then now() else directory_cv_private.view_limits.window_at end
  returning hits into n;
  if n>(case when bucket_key='global' then 180 else 20 end) then return jsonb_build_object('limited',true);end if;
 end loop;
 return item;
end; $$;
revoke all on function public.directory_cv_open_v1(uuid) from public,anon,authenticated;
grant execute on function public.directory_cv_open_v1(uuid) to service_role;
