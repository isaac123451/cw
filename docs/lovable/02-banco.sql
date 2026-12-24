-- =====================================================================
-- CRM de reputação — banco no Lovable Cloud (não precisa de conta no Supabase)
-- Rodar no Lovable: Database > Manage > SQL editor > colar tudo > Run.
-- Roda uma vez, num projeto novo, com o banco vazio.
--
-- Ideia central (o que o CW Reputação ensinou):
--   CONTA (o restaurante) é o centro. Tudo pendura nela.
--   CASO é qualquer atendimento de qualquer canal (Reclame Aqui, NPS,
--   Redes, Google, WhatsApp) — uma tabela só, com uma tabela 1:1 para o
--   que é só do Reclame Aqui e outra para o que é só do NPS.
--   INTERAÇÃO é a linha do tempo: tentativa, conversa, nota, troca de etapa.
--   ETAPA é cadastro (não código), com um PAPEL fixo que as contas usam.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type papel_usuario as enum ('admin', 'gestor', 'agente', 'leitura');
create type canal as enum ('reclame_aqui', 'nps', 'redes', 'google', 'whatsapp');
-- O papel da etapa é o que as contas leem; o NOME a operação muda à vontade.
create type papel_da_etapa as enum (
  'entrada',              -- chegou, ninguém pegou
  'em_tratativa',         -- alguém está resolvendo
  'aguardando_cliente',   -- esperando o cliente responder
  'aguardando_avaliacao', -- RA: respondida, esperando o consumidor avaliar
  'resolvido',            -- final positivo
  'nao_resolvido',        -- final negativo
  'sem_retorno',          -- final: o cliente sumiu
  'sem_tratativa'         -- final: encerrado sem contato (lote, engano)
);
create type tipo_interacao as enum (
  'tentativa', 'conversa', 'ligacao', 'email', 'nota',
  'mudanca_de_etapa', 'resposta_publica', 'replica', 'avaliacao', 'confirmacao'
);
create type resultado_tentativa as enum ('aguardando', 'sem_resposta', 'respondeu');
create type origem_registro as enum ('manual', 'ia', 'integracao', 'extensao', 'importacao');
create type resposta_confianca as enum ('sim', 'parcialmente', 'nao');

-- ---------------------------------------------------------------------
-- Pessoas
-- ---------------------------------------------------------------------
create table perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null,
  email text not null,
  papel papel_usuario not null default 'agente',
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- O perfil de quem entrou. O app chama `rpc('garantir_perfil')` depois do login.
-- O PRIMEIRO a entrar vira admin ativo. Os outros nascem INATIVOS: não leem
-- nada até um admin liberar em Cadastros > Pessoas — cadastro aberto não pode
-- dar acesso a dado de cliente.
create or replace function garantir_perfil() returns perfis
language plpgsql security definer set search_path = public as $$
declare u auth.users; p perfis; primeiro boolean;
begin
  if auth.uid() is null then raise exception 'Entre para continuar.'; end if;
  select * into p from perfis where id = auth.uid();
  if found then return p; end if;
  lock table perfis in share row exclusive mode;   -- dois "primeiros" ao mesmo tempo: só um vira admin
  select not exists (select 1 from perfis) into primeiro;
  select * into u from auth.users where id = auth.uid();
  insert into perfis (id, nome, email, papel, ativo)
  values (u.id, coalesce(nullif(u.raw_user_meta_data->>'nome', ''), split_part(u.email, '@', 1)), u.email,
          case when primeiro then 'admin' else 'agente' end::papel_usuario, primeiro)
  on conflict (id) do nothing;
  select * into p from perfis where id = auth.uid();
  return p;
end $$;
revoke all on function garantir_perfil() from public;
grant execute on function garantir_perfil() to authenticated;

-- O papel de quem está logado — usado em todas as regras de acesso.
create or replace function papel_atual() returns papel_usuario
language sql stable security definer set search_path = public as $$
  select papel from perfis where id = auth.uid() and ativo
$$;
create or replace function pode_editar() returns boolean
language sql stable as $$ select papel_atual() in ('admin', 'gestor', 'agente') $$;
create or replace function e_gestor() returns boolean
language sql stable as $$ select papel_atual() in ('admin', 'gestor') $$;

-- ---------------------------------------------------------------------
-- Contas (o restaurante) e contatos
-- ---------------------------------------------------------------------
create table contas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  -- Só dígitos. Vínculo é por documento, NUNCA por nome (lição do CW Reputação).
  documento text unique,
  id_no_portal text unique,          -- o company_id do portal da Cardápio Web
  plano text,
  cidade text,
  uf char(2),
  telefone text,                     -- só dígitos, com DDD
  email text,
  situacao text not null default 'ativa' check (situacao in ('ativa', 'cancelada', 'em_risco', 'teste')),
  responsavel_id uuid references perfis(id),
  observacoes text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index on contas (lower(nome));

create table contatos (
  id uuid primary key default gen_random_uuid(),
  conta_id uuid references contas(id) on delete set null,
  nome text not null,
  telefone text,                     -- só dígitos, com 55 e DDD
  email text,
  cargo text,
  principal boolean not null default false,
  -- "É este cliente": quem confirmou o vínculo à mão, e quando.
  vinculado_por uuid references perfis(id),
  vinculado_em timestamptz,
  criado_em timestamptz not null default now()
);
create index on contatos (telefone);
create index on contatos (lower(email));

-- ---------------------------------------------------------------------
-- Cadastros que a operação mexe (sem deploy)
-- ---------------------------------------------------------------------
create table etapas (
  id uuid primary key default gen_random_uuid(),
  canal canal not null,
  nome text not null,
  papel papel_da_etapa not null,
  ordem int not null default 0,
  cor text not null default '#7B3FBF',
  ativa boolean not null default true,
  unique (canal, nome)
);

create table categorias (
  id uuid primary key default gen_random_uuid(),
  canal canal not null,
  nome text not null,
  pai_id uuid references categorias(id) on delete cascade,   -- subcategoria aponta para a categoria
  ativa boolean not null default true,
  unique (canal, pai_id, nome)
);

create table causas_raiz (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  area text,                         -- Atendimento, Suporte N2, Financeiro, Comercial, Desenvolvimento, Implantação
  prazo_horas int,                   -- prazo interno da área, em horas úteis
  palavras text[] not null default '{}',
  ativa boolean not null default true
);

create table tags (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  cor text not null default '#71717A'
);

-- ---------------------------------------------------------------------
-- Casos (qualquer canal)
-- ---------------------------------------------------------------------
create table casos (
  id uuid primary key default gen_random_uuid(),
  canal canal not null,
  codigo_externo text,               -- ID do Reclame Aqui (só número), id do Wootric, link do post…
  conta_id uuid references contas(id) on delete set null,
  contato_id uuid references contatos(id) on delete set null,
  titulo text not null,
  descricao text not null default '',
  categoria_id uuid references categorias(id),
  subcategoria_id uuid references categorias(id),
  causa_raiz_id uuid references causas_raiz(id),
  etapa_id uuid references etapas(id),
  responsavel_id uuid references perfis(id),
  prioridade text not null default 'normal' check (prioridade in ('baixa', 'normal', 'alta', 'urgente')),
  aberto_em timestamptz not null,    -- a data DO CANAL (reclamação, resposta da pesquisa), não a da importação
  primeiro_contato_em timestamptz,
  prazo_em timestamptz,              -- calculado em horas úteis pelas regras
  encerrado_em timestamptz,
  desfecho text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (canal, codigo_externo)
);
create index on casos (canal, aberto_em desc);
create index on casos (conta_id);
create index on casos (responsavel_id, encerrado_em);
create index on casos (etapa_id);

-- Só do Reclame Aqui
create table casos_ra (
  caso_id uuid primary key references casos(id) on delete cascade,
  link text,
  consumidor text,
  resposta_publica text,
  respondida_em timestamptz,
  avaliada boolean not null default false,
  avaliada_em timestamptz,
  nota int check (nota between 0 and 10),
  resolvido boolean,
  voltaria boolean,
  consideracao_final text,
  desconsiderada boolean not null default false,   -- o RA tirou a avaliação da conta
  moderacao_pedida_em timestamptz,
  moderacao_resultado text
);

-- Só do NPS
create table casos_nps (
  caso_id uuid primary key references casos(id) on delete cascade,
  nota int not null check (nota between 0 and 10),
  comentario text not null default '',
  segmento text generated always as (
    case when nota >= 9 then 'promotor' when nota >= 7 then 'neutro' else 'detrator' end
  ) stored,
  tipo_tratativa text,               -- Reclamação, Sugestão, Elogio, Engano…
  humor_depois int check (humor_depois between 1 and 5),
  confirmado_em timestamptz,         -- o cliente confirmou que resolveu
  confianca resposta_confianca,      -- a pergunta de confiança (KR1)
  confianca_em timestamptz,
  enviado_ao_wootric_em timestamptz
);

create table caso_tags (
  caso_id uuid references casos(id) on delete cascade,
  tag_id uuid references tags(id) on delete cascade,
  origem origem_registro not null default 'manual',
  primary key (caso_id, tag_id)
);

-- ---------------------------------------------------------------------
-- Linha do tempo
-- ---------------------------------------------------------------------
create table interacoes (
  id uuid primary key default gen_random_uuid(),
  caso_id uuid references casos(id) on delete cascade,
  conta_id uuid references contas(id) on delete cascade,
  tipo tipo_interacao not null,
  meio text,                         -- whatsapp, telefone, email, portal
  resultado resultado_tentativa,     -- só para tentativa
  texto text not null default '',
  dados jsonb,                       -- etapa de/para, nota antiga/nova…
  autor_id uuid references perfis(id),
  origem origem_registro not null default 'manual',
  criado_em timestamptz not null default now(),
  check (caso_id is not null or conta_id is not null)
);
create index on interacoes (caso_id, criado_em);
create index on interacoes (conta_id, criado_em);

-- Conversa do WhatsApp guardada pela extensão (fase 2)
create table conversas (
  id uuid primary key default gen_random_uuid(),
  telefone text,
  nome_na_agenda text not null default '',
  numero_nosso text,                 -- qual WhatsApp da empresa
  conta_id uuid references contas(id) on delete set null,
  caso_id uuid references casos(id) on delete set null,
  resumo text,
  atualizado_em timestamptz not null default now()
);
create table mensagens (
  id uuid primary key default gen_random_uuid(),
  conversa_id uuid not null references conversas(id) on delete cascade,
  de text not null check (de in ('nos', 'cliente')),
  texto text not null,
  em timestamptz,
  automatica boolean not null default false,       -- robô do restaurante: não conta como "respondeu"
  unique (conversa_id, de, em, texto)
);

-- ---------------------------------------------------------------------
-- Agenda, metas, painel oficial
-- ---------------------------------------------------------------------
create table tarefas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  vence_em date not null,
  hora time,
  feita boolean not null default false,
  feita_em timestamptz,
  responsavel_id uuid references perfis(id),
  caso_id uuid references casos(id) on delete cascade,
  conta_id uuid references contas(id) on delete cascade,
  origem origem_registro not null default 'manual',
  criado_em timestamptz not null default now()
);
create index on tarefas (responsavel_id, vence_em) where not feita;

create table metas (
  id uuid primary key default gen_random_uuid(),
  mes char(7) not null,              -- '2027-01'
  canal canal not null,
  indicador text not null,           -- nota, resposta, solucao, voltaria, nps, contatados…
  alvo numeric not null,
  unique (mes, canal, indicador)
);

-- O painel que o próprio Reclame Aqui publica, lido pela extensão (o oficial; comparar com ele)
create table paineis_ra (
  id uuid primary key default gen_random_uuid(),
  empresa text not null,             -- slug no RA: a nossa e as concorrentes
  dia date not null,
  janela text not null,              -- SIX_MONTHS, TWELVE_MONTHS…
  inicio date,
  fim date,
  dados jsonb not null,              -- nota, resposta, solucao, voltaria, recebidas, avaliadas…
  unique (empresa, dia, janela)
);

create table configuracoes (
  id int primary key default 1 check (id = 1),
  expediente jsonb not null default '{"inicio":"08:00","fim":"18:00","dias":[1,2,3,4,5]}',
  feriados date[] not null default '{}',
  prazo_resposta_ra_dias int not null default 6,
  prazo_primeiro_contato_nps_horas int not null default 16
);
insert into configuracoes default values;

create table auditoria (
  id bigint generated always as identity primary key,
  tabela text not null,
  registro_id text not null,
  acao text not null,
  antes jsonb,
  depois jsonb,
  autor_id uuid default auth.uid(),
  em timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Gatilhos: atualizado_em, auditoria, interação ao trocar de etapa
-- ---------------------------------------------------------------------
create or replace function tocar_atualizado() returns trigger language plpgsql as $$
begin new.atualizado_em = now(); return new; end $$;
create trigger t_contas_atualizado before update on contas for each row execute function tocar_atualizado();
create trigger t_casos_atualizado before update on casos for each row execute function tocar_atualizado();

create or replace function auditar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into auditoria (tabela, registro_id, acao, antes, depois)
  values (tg_table_name, coalesce(new.id, old.id)::text, tg_op,
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;
create trigger a_casos after insert or update or delete on casos for each row execute function auditar();
create trigger a_contas after insert or update or delete on contas for each row execute function auditar();

-- Trocar de etapa grava na linha do tempo e, se a etapa é final, encerra.
create or replace function ao_trocar_etapa() returns trigger
language plpgsql security definer set search_path = public as $$
declare p papel_da_etapa;
begin
  if new.etapa_id is distinct from old.etapa_id then
    select papel into p from etapas where id = new.etapa_id;
    if p in ('resolvido', 'nao_resolvido', 'sem_retorno', 'sem_tratativa') then
      new.encerrado_em = coalesce(new.encerrado_em, now());
    else
      new.encerrado_em = null;
    end if;
    insert into interacoes (caso_id, conta_id, tipo, dados, autor_id)
    values (new.id, new.conta_id, 'mudanca_de_etapa',
            jsonb_build_object('de', old.etapa_id, 'para', new.etapa_id), auth.uid());
  end if;
  return new;
end $$;
create trigger t_casos_etapa before update of etapa_id on casos for each row execute function ao_trocar_etapa();

-- ---------------------------------------------------------------------
-- Acesso (RLS): todo mundo logado lê; agente+ escreve; gestor+ mexe em cadastro
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['contas','contatos','casos','casos_ra','casos_nps','caso_tags','interacoes','conversas','mensagens','tarefas'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy ler on %I for select to authenticated using (papel_atual() is not null)', t);
    execute format('create policy escrever on %I for insert to authenticated with check (pode_editar())', t);
    execute format('create policy alterar on %I for update to authenticated using (pode_editar())', t);
    execute format('create policy apagar on %I for delete to authenticated using (e_gestor())', t);
  end loop;
  foreach t in array array['etapas','categorias','causas_raiz','tags','metas','paineis_ra','configuracoes'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy ler on %I for select to authenticated using (papel_atual() is not null)', t);
    execute format('create policy gerir on %I for all to authenticated using (e_gestor()) with check (e_gestor())', t);
  end loop;
end $$;

alter table perfis enable row level security;
create policy ler on perfis for select to authenticated using (papel_atual() is not null or id = auth.uid());
-- Só admin muda perfil (inclusive papel): ninguém se promove sozinho.
create policy gerir on perfis for update to authenticated using (papel_atual() = 'admin') with check (papel_atual() = 'admin');

alter table auditoria enable row level security;
create policy ler on auditoria for select to authenticated using (e_gestor());

-- ---------------------------------------------------------------------
-- Etapas de partida (a operação renomeia depois; o papel fica)
-- ---------------------------------------------------------------------
insert into etapas (canal, nome, papel, ordem, cor) values
  ('reclame_aqui', 'Nova', 'entrada', 0, '#6366F1'),
  ('reclame_aqui', 'Em tratativa', 'em_tratativa', 1, '#F59E0B'),
  ('reclame_aqui', 'Aguardando cliente', 'aguardando_cliente', 2, '#0EA5E9'),
  ('reclame_aqui', 'Aguardando avaliação', 'aguardando_avaliacao', 3, '#8B5CF6'),
  ('reclame_aqui', 'Avaliado como resolvido', 'resolvido', 4, '#10B981'),
  ('reclame_aqui', 'Avaliado como não resolvido', 'nao_resolvido', 5, '#EF4444'),
  ('reclame_aqui', 'Sem retorno', 'sem_retorno', 6, '#71717A'),
  ('nps', 'Novo', 'entrada', 0, '#6366F1'),
  ('nps', 'Em tratativa', 'em_tratativa', 1, '#F59E0B'),
  ('nps', 'Aguardando resposta', 'aguardando_cliente', 2, '#0EA5E9'),
  ('nps', 'Resolvido', 'resolvido', 3, '#10B981'),
  ('nps', 'Sem retorno', 'sem_retorno', 4, '#71717A'),
  ('nps', 'Sem tratativa', 'sem_tratativa', 5, '#A1A1AA'),
  ('redes', 'Novo', 'entrada', 0, '#6366F1'),
  ('redes', 'Em tratativa', 'em_tratativa', 1, '#F59E0B'),
  ('redes', 'Resolvido', 'resolvido', 2, '#10B981'),
  ('redes', 'Sem retorno', 'sem_retorno', 3, '#71717A'),
  ('google', 'Nova', 'entrada', 0, '#6366F1'),
  ('google', 'Respondida', 'resolvido', 1, '#10B981');
