-- =====================================================================
-- Modellini – struttura completa del database (Supabase / PostgreSQL)
--
-- Serve per creare il database da zero su un progetto Supabase nuovo (anche per ripartire
-- da un backup): SQL Editor → New query → incolla tutto questo file → Run. Si può rieseguire senza danni.
--
-- Poi, sempre nel SQL Editor, registra la prima persona che potrà modificare:
--     insert into membri (email, nome, ruolo) values ('email@esempio.it', 'Nome', 'editor');
-- Le altre persone si aggiungono dall'app (Impostazioni → Persone).
--
-- Le modifiche successive arrivano come file "aggiornamento-NN-descrizione.sql" e sono riportate anche qui.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Persone che possono entrare e ruoli
-- ---------------------------------------------------------------------
create table if not exists membri (
    email text primary key,
    nome text not null default '',
    ruolo text not null default 'lettore' check (ruolo in ('editor', 'lettore')),
    creato timestamptz not null default now()
);

-- Email dell'utente collegato, in minuscolo.
create or replace function email_corrente() returns text
language sql stable as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

-- true se l'utente collegato è una persona registrata.
create or replace function is_membro() returns boolean
language sql stable security definer set search_path = public as $$
    select exists (select 1 from membri where lower(email) = email_corrente())
$$;

-- true se l'utente collegato può modificare i dati.
create or replace function is_editor() returns boolean
language sql stable security definer set search_path = public as $$
    select exists (select 1 from membri where lower(email) = email_corrente() and ruolo = 'editor')
$$;

-- ---------------------------------------------------------------------
-- Modellini della collezione (dal foglio "lista" dell'Excel)
-- ---------------------------------------------------------------------
create table if not exists modellini (
    id uuid primary key default gen_random_uuid(),
    numero text not null default '',          -- numero di collezione, anche con lettera (42A)
    casa text not null default '',            -- Dolonne / Milano
    scaffale text not null default '',        -- 1…5, sala, camera, scala, soppalco…
    cod text not null default '',             -- gruppo di modellini simili (A1, A3, N2, P…)
    marca text not null default '',
    modello text not null default '',
    tipo text not null default '',            -- es. 997.2
    versione text not null default '',        -- es. GT3 RS
    genere text not null default '' check (genere in ('', 'stradale', 'corsa')),
    colore text not null default '',
    anno integer check (anno between 1880 and 2100),
    scala text not null default '',           -- 1:43, 1:18…
    produttore text not null default '',
    codice text not null default '',          -- codice di catalogo
    tiratura text not null default '',        -- es. 0744/1.000
    natale boolean not null default false,    -- edizione di Natale (colonna Xmas)
    scatola boolean not null default false,   -- scatola originale conservata
    modificata boolean not null default false,
    note text not null default '',
    descrizione text not null default '',     -- storia dell'auto vera
    foto text[] not null default '{}',        -- percorsi nello spazio "file" (foto/…); la prima è la copertina
    creato timestamptz not null default now(),
    aggiornato timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Desideri: modellini interessanti o da prendere (fogli "interessanti" e "da prendere")
-- ---------------------------------------------------------------------
create table if not exists desideri (
    id uuid primary key default gen_random_uuid(),
    titolo text not null default '',
    codice text not null default '',
    link text not null default '',
    note text not null default '',
    stato text not null default 'interessante' check (stato in ('interessante', 'da prendere')),
    creato timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Impostazioni condivise (es. data dell'ultimo backup)
-- ---------------------------------------------------------------------
create table if not exists impostazioni (
    id uuid primary key default gen_random_uuid(),
    chiave text not null unique,
    valore jsonb not null default '{}'
);

-- Data dell'ultima modifica, aggiornata dal database.
create or replace function segna_aggiornato() returns trigger
language plpgsql as $$ begin new.aggiornato = now(); return new; end $$;
drop trigger if exists modellini_aggiornato on modellini;
create trigger modellini_aggiornato before update on modellini for each row execute function segna_aggiornato();

-- ---------------------------------------------------------------------
-- Regole di accesso: le persone registrate leggono, gli editor modificano.
-- ---------------------------------------------------------------------
do $$
declare
    tabella text;
begin
    foreach tabella in array array['membri', 'modellini', 'desideri', 'impostazioni'] loop
        execute format('alter table %I enable row level security', tabella);
        execute format('drop policy if exists "lettura membri" on %I', tabella);
        execute format('drop policy if exists "modifica editor" on %I', tabella);
        execute format('create policy "lettura membri" on %I for select using (is_membro())', tabella);
        execute format('create policy "modifica editor" on %I for all using (is_editor()) with check (is_editor())', tabella);
        -- Aggiornamenti in tempo reale verso tutti i dispositivi.
        begin
            execute format('alter publication supabase_realtime add table %I', tabella);
        exception when duplicate_object then null;
        end;
    end loop;
end $$;

-- Permessi delle tabelle (aggiornamento 01): solo gli utenti collegati, mai gli anonimi.
-- Poi le regole RLS qui sopra decidono chi legge e chi modifica.
grant usage on schema public to authenticated;
grant select, insert, update, delete on membri, modellini, desideri, impostazioni to authenticated;
revoke all on membri, modellini, desideri, impostazioni from anon;
grant execute on function email_corrente(), is_membro(), is_editor() to authenticated;

-- ---------------------------------------------------------------------
-- Foto: spazio privato "file" (foto/… grandi, miniature/… piccole), link firmati a tempo.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('file', 'file', false)
on conflict (id) do nothing;

drop policy if exists "file lettura membri" on storage.objects;
drop policy if exists "file caricamento editor" on storage.objects;
drop policy if exists "file modifica editor" on storage.objects;
drop policy if exists "file eliminazione editor" on storage.objects;

create policy "file lettura membri" on storage.objects
    for select using (bucket_id = 'file' and is_membro());
create policy "file caricamento editor" on storage.objects
    for insert with check (bucket_id = 'file' and is_editor());
create policy "file modifica editor" on storage.objects
    for update using (bucket_id = 'file' and is_editor());
create policy "file eliminazione editor" on storage.objects
    for delete using (bucket_id = 'file' and is_editor());

-- ---------------------------------------------------------------------
-- "Risveglio": usata dal controllo automatico di GitHub due volte a settimana,
-- per evitare che il progetto gratuito venga sospeso per inattività. Non restituisce dati.
-- ---------------------------------------------------------------------
create or replace function risveglio() returns text
language sql stable security definer set search_path = public as $$
    select 'ok'::text
$$;
grant execute on function risveglio() to anon;
