-- Prévia. Carga inicial privada em transação única após aprovação.
begin;
create table if not exists private.personal_book (
  singleton boolean primary key default true check(singleton),
  version integer not null default 0,
  rows jsonb not null default '[]' check(jsonb_typeof(rows)='array'),
  barter uuid[] not null default '{}',
  years int[] not null default '{}'
);
alter table private.personal_book enable row level security;
revoke all on private.personal_book from public,anon,authenticated;
create or replace function public.personal_book() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform private.finance_require_admin();
 return (select to_jsonb(b) from private.personal_book b where singleton);
end $$;
create or replace function public.personal_row_save(p_row jsonb,p_version int) returns void language plpgsql security definer set search_path='' as $$
declare b private.personal_book%rowtype; old_row jsonb;
begin
 perform private.finance_require_admin();
 select * into b from private.personal_book where singleton for update;
 if not found or p_version is distinct from b.version then raise exception 'Atualize a tela antes de salvar.'; end if;
 if p_row->>'kind'='profile' then
  if not exists(select 1 from private.finance_clients where bucket=p_row->>'person' and code=p_row->>'code' and not archived)
    or (p_row->>'start' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and (p_row->>'start')::date between date '1900-01-01' and (now() at time zone 'America/Sao_Paulo')::date) is not true
    then raise exception 'Confira cadastro e data inicial';end if;
  select v into old_row from jsonb_array_elements(b.rows) v where v->>'kind'='profile' and v->>'code'=p_row->>'code' and v->>'person'=p_row->>'person';
  update private.personal_book set rows=coalesce((select jsonb_agg(v) from jsonb_array_elements(b.rows) v where v is distinct from old_row),'[]'::jsonb)
   ||jsonb_build_array(coalesce(old_row,'{}'::jsonb)||jsonb_build_object('kind','profile','id','profile-'||(p_row->>'code'),'month',left(p_row->>'start',7),'start',p_row->>'start','person',p_row->>'person','code',p_row->>'code')), version=b.version+1 where singleton;
  return;
 end if;
 if p_row->>'month'>to_char(now() at time zone 'America/Sao_Paulo','YYYY-MM') then raise exception 'Aguarde o início do mês';end if;
 if (p_row->>'kind' in ('asset','cost','extra','company') and length(trim(p_row->>'name')) between 1 and 100
 and p_row->>'month' ~ '^20[0-9]{2}-(0[1-9]|1[012])$' and length(p_row->>'id') between 1 and 80
 and jsonb_typeof(p_row->'cents')='number' and p_row->>'cents' ~ '^[0-9]{1,10}$'
 and (p_row->>'kind'<>'cost' or (p_row->>'mode' in ('fixed','monthly','variable') and p_row->>'area' in ('Casa','Pessoal')))) is not true then raise exception 'Dados inválidos'; end if;
 if exists(select 1 from jsonb_array_elements(b.rows) r where r->>'id'=p_row->>'id' and r->>'kind'<>p_row->>'kind') then raise exception 'Categoria inválida'; end if;
 if p_row->>'kind' in ('cost','extra') and (coalesce(p_row->>'person','') not in ('leandro','leonardo')
  or exists(select 1 from jsonb_array_elements(b.rows) r where r->>'id'=p_row->>'id' and coalesce(r->>'person','leandro')<>p_row->>'person')) then raise exception 'Confira o titular';end if;
 if p_row->>'kind'='company' then
  if (p_row->>'group' in ('team','mei','ads','gpt','claude','other') and p_row->>'method' in ('pix','card','other')
    and p_row->'pending'='false'::jsonb and (p_row->>'cents')::bigint>0
    and left(p_row->>'day',7)=p_row->>'month' and to_char((p_row->>'day')::date,'YYYY-MM-DD')=p_row->>'day') is not true
    then raise exception 'Confira o pagamento da empresa';end if;
  if exists(select 1 from jsonb_array_elements(b.rows) r where r->>'id'=p_row->>'id' and r->>'month'<>p_row->>'month') then raise exception 'Competência diferente';end if;
 end if;
 if p_row->>'kind'='asset' then
  select r into old_row from jsonb_array_elements(b.rows) r where r->>'id'=p_row->>'id' order by r->>'month' desc limit 1;
  if old_row is null or p_row->>'month'<old_row->>'month' or (jsonb_typeof(p_row->'yield')='number' and p_row->>'yield' ~ '^-?[0-9]{1,10}$') is not true then raise exception 'Confira o rendimento e o mês';end if;
  p_row:=old_row||jsonb_build_object('month',p_row->>'month','yield',p_row->'yield','cents',p_row->'cents');
 end if;
 update private.personal_book set rows=coalesce((select jsonb_agg(r) from jsonb_array_elements(b.rows) r where (r->>'id',r->>'month')<>(p_row->>'id',p_row->>'month')),'[]'::jsonb)||jsonb_build_array(p_row),version=b.version+1,
 years=array(select distinct unnest(b.years||array[left(p_row->>'month',4)::int])) where singleton;
end $$;
revoke all on function public.personal_book(),public.personal_row_save(jsonb,int) from public,anon;
grant execute on function public.personal_book(),public.personal_row_save(jsonb,int) to authenticated;
commit;
