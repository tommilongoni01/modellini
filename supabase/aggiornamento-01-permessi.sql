-- =====================================================================
-- Aggiornamento 01 – permessi delle tabelle per gli utenti collegati
--
-- I progetti Supabase recenti non danno più in automatico l'accesso alle tabelle create con SQL.
-- Qui lo si concede SOLO a chi ha fatto l'accesso ("authenticated"); i visitatori anonimi restano fuori.
-- Chi vede e chi modifica lo decidono comunque le regole RLS (membri leggono, editor modificano).
--
-- Come eseguirlo: Supabase → SQL Editor → New query → incolla tutto → Run. Si può rieseguire senza danni.
-- =====================================================================

grant usage on schema public to authenticated;
grant select, insert, update, delete on membri, modellini, desideri, impostazioni to authenticated;
revoke all on membri, modellini, desideri, impostazioni from anon;
grant execute on function email_corrente(), is_membro(), is_editor() to authenticated;
