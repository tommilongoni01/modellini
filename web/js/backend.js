// Accesso ai dati: Supabase (dati condivisi), modalità prova (localStorage) oppure un backup aperto in sola lettura.
// Tutti espongono la stessa interfaccia, così il resto dell'app non sa dove sono i dati.
import { CONFIG } from './config.js';

export const TABELLE = ['membri', 'modellini', 'desideri', 'impostazioni'];

const BUCKET = 'file';

export function nuovoId() {
    return crypto.randomUUID ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
            const r = Math.random() * 16 | 0;
            return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
        });
}

// La chiave della tabella "membri" è l'email, per le altre è l'id.
export const chiave = tabella => tabella === 'membri' ? 'email' : 'id';

// Supabase restituisce al massimo 1000 righe per richiesta: si legge a pagine, in un ordine stabile.
const PAGINA = 1000;
async function tuttaLaTabella(costruisci) {
    const righe = [];
    for (let da = 0; ; da += PAGINA) {
        const { data, error } = await costruisci().range(da, da + PAGINA - 1);
        if (error) throw new Error(error.message);
        righe.push(...(data ?? []));
        if (!data || data.length < PAGINA) return righe;
    }
}

// ---------------------------------------------------------------------
// Supabase
// ---------------------------------------------------------------------
function creaSupabase() {
    const client = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseChiave, {
        auth: { persistSession: true, autoRefreshToken: true, storageKey: 'modellini.sessione' }
    });
    const cacheUrl = new Map();
    const controlla = ({ data, error }) => {
        if (error) throw new Error(error.message);
        return data;
    };

    return {
        modo: 'supabase',
        async sessione() {
            const { data } = await client.auth.getSession();
            return data.session ? { email: data.session.user.email.toLowerCase() } : null;
        },
        async inviaCodice(email) {
            controlla(await client.auth.signInWithOtp({ email, options: { shouldCreateUser: true } }));
        },
        async verificaCodice(email, codice) {
            controlla(await client.auth.verifyOtp({ email, token: codice, type: 'email' }));
        },
        async esci() { await client.auth.signOut(); },
        async leggi(tabella) {
            return tuttaLaTabella(() => client.from(tabella).select('*').order(chiave(tabella)));
        },
        async salva(tabella, riga) {
            const record = { ...riga };
            if (tabella !== 'membri' && !record.id) record.id = nuovoId();
            const [salvata] = controlla(await client.from(tabella).upsert(record).select());
            return salvata ?? record;
        },
        async salvaMolti(tabella, righe) {
            if (!righe.length) return [];
            const record = righe.map(r => (tabella !== 'membri' && !r.id) ? { ...r, id: nuovoId() } : r);
            return controlla(await client.from(tabella).upsert(record).select());
        },
        async elimina(tabella, id) {
            controlla(await client.from(tabella).delete().eq(chiave(tabella), id));
        },
        async carica(file, percorso) {
            controlla(await client.storage.from(BUCKET).upload(percorso, file, { upsert: true, contentType: file.type || undefined }));
            return percorso;
        },
        async url(percorso) {
            if (!percorso) return '';
            const salvato = cacheUrl.get(percorso);
            if (salvato && salvato.scade > Date.now()) return salvato.url;
            const dati = controlla(await client.storage.from(BUCKET).createSignedUrl(percorso, 60 * 60 * 6));
            cacheUrl.set(percorso, { url: dati.signedUrl, scade: Date.now() + 1000 * 60 * 60 * 5 });
            return dati.signedUrl;
        },
        async rimuoviFile(percorsi) {
            const elenco = [percorsi].flat().filter(Boolean);
            if (elenco.length) await client.storage.from(BUCKET).remove(elenco);
        },
        /// Tutti i file dello spazio condiviso (per il backup), cartella per cartella.
        async elencaFile(cartella = '') {
            const elenco = [];
            for (let da = 0; ; da += 1000) {
                const voci = controlla(await client.storage.from(BUCKET).list(cartella, { limit: 1000, offset: da, sortBy: { column: 'name', order: 'asc' } }));
                for (const v of voci) {
                    const percorso = cartella ? `${cartella}/${v.name}` : v.name;
                    // Le cartelle non hanno id; ".emptyFolderPlaceholder" è un segnaposto di Supabase.
                    if (v.id === null) elenco.push(...await this.elencaFile(percorso));
                    else if (v.name !== '.emptyFolderPlaceholder') elenco.push(percorso);
                }
                if (voci.length < 1000) return elenco;
            }
        },
        async scaricaFile(percorso) {
            return controlla(await client.storage.from(BUCKET).download(percorso));
        },
        // Avvisa quando un'altra persona (o un altro dispositivo) modifica una tabella.
        ascolta(callback) {
            const canale = client.channel('modellini');
            for (const tabella of TABELLE) {
                canale.on('postgres_changes', { event: '*', schema: 'public', table: tabella }, () => callback(tabella));
            }
            canale.subscribe();
            return () => client.removeChannel(canale);
        }
    };
}

// ---------------------------------------------------------------------
// Modalità prova: tutto nel localStorage di questo browser.
// ---------------------------------------------------------------------
export const EMAIL_PROVA = 'prova@modellini';

function creaProva() {
    const CHIAVE = 'modellini.prova';
    const fileTemporanei = new Map();
    let dati = {};
    try { dati = JSON.parse(localStorage.getItem(CHIAVE) || '{}'); } catch { dati = {}; }
    const scrivi = () => {
        try { localStorage.setItem(CHIAVE, JSON.stringify(dati)); } catch (e) { console.warn('Spazio esaurito', e); }
    };
    const righe = tabella => (dati[tabella] ??= []);

    return {
        modo: 'prova',
        async sessione() { return { email: EMAIL_PROVA }; },
        async inviaCodice() {},
        async verificaCodice() {},
        async esci() {},
        async leggi(tabella) {
            if (tabella === 'membri' && !righe('membri').length) {
                righe('membri').push({ email: EMAIL_PROVA, nome: 'Prova', ruolo: 'editor' });
            }
            return structuredClone(righe(tabella));
        },
        async salva(tabella, riga) {
            // Copia semplice: i dati dell'app sono "reattivi" e structuredClone non li accetta.
            const record = JSON.parse(JSON.stringify(riga));
            const k = chiave(tabella);
            if (!record[k]) record[k] = nuovoId();
            const elenco = righe(tabella);
            const indice = elenco.findIndex(r => r[k] === record[k]);
            if (indice >= 0) elenco[indice] = { ...elenco[indice], ...record };
            else elenco.push(record);
            scrivi();
            return structuredClone(indice >= 0 ? elenco[indice] : record);
        },
        async salvaMolti(tabella, nuove) {
            const salvate = [];
            for (const riga of nuove) salvate.push(await this.salva(tabella, riga));
            return salvate;
        },
        async elimina(tabella, id) {
            const k = chiave(tabella);
            dati[tabella] = righe(tabella).filter(r => r[k] !== id);
            scrivi();
        },
        async carica(file, percorso) {
            // In prova le foto caricate restano solo finché la pagina è aperta.
            fileTemporanei.set(percorso, file);
            return percorso;
        },
        async url(percorso) {
            const file = fileTemporanei.get(percorso);
            return file ? URL.createObjectURL(file) : '';
        },
        async rimuoviFile(percorsi) { for (const p of [percorsi].flat()) fileTemporanei.delete(p); },
        async elencaFile() { return [...fileTemporanei.keys()]; },
        async scaricaFile(percorso) {
            const file = fileTemporanei.get(percorso);
            if (!file) throw new Error(`File non trovato: ${percorso}`);
            return file;
        },
        ascolta() { return () => {}; },
        azzera() { dati = {}; scrivi(); }
    };
}

// ---------------------------------------------------------------------
// Backup aperto da un file ZIP: tutto in sola lettura, niente internet.
// ---------------------------------------------------------------------
export const EMAIL_BACKUP = 'backup@modellini';

function creaBackup(tabelle, file) {
    const url = new Map();
    const solaLettura = async () => { throw new Error('Stai consultando un backup: i dati non si possono modificare.'); };
    return {
        modo: 'backup',
        async sessione() { return { email: EMAIL_BACKUP }; },
        async leggi(tabella) {
            const elenco = structuredClone(tabelle[tabella] ?? []);
            // Chi consulta il backup entra in sola lettura.
            if (tabella === 'membri') elenco.push({ email: EMAIL_BACKUP, nome: 'Backup', ruolo: 'lettore' });
            return elenco;
        },
        salva: solaLettura, salvaMolti: solaLettura, elimina: solaLettura, carica: solaLettura, rimuoviFile: solaLettura,
        inviaCodice: solaLettura, verificaCodice: solaLettura,
        async esci() {},
        async url(percorso) {
            if (!percorso) return '';
            if (!url.has(percorso)) {
                const voce = file.get(percorso);
                if (!voce) return '';
                url.set(percorso, URL.createObjectURL(await voce.blob()));
            }
            return url.get(percorso);
        },
        async elencaFile() { return [...file.keys()]; },
        async scaricaFile(percorso) { return file.get(percorso).blob(); },
        ascolta() { return () => {}; }
    };
}

export let backend = CONFIG.supabaseUrl && CONFIG.supabaseChiave ? creaSupabase() : creaProva();

/// Passa a consultare un backup (tabelle: { nome: [righe] }, file: Map percorso → { blob() }).
export function usaBackup(tabelle, file) { backend = creaBackup(tabelle, file); }
