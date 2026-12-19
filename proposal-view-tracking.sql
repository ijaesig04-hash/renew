begin;
alter table public.consents add column if not exists viewed_at timestamptz;
create or replace function public.proposal_mark_view(t text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if t is null or length(t) < 24 then return false; end if;
  update public.consents set viewed_at = coalesce(viewed_at, now())
  where token = t and info->>'kind' = 'P';
  return found;
end;
$$;
revoke all on function public.proposal_mark_view(text) from public;
grant execute on function public.proposal_mark_view(text) to anon, authenticated;
commit;
