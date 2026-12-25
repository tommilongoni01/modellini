// Stato condiviso dell'app: dati di tutte le tabelle, utente collegato e ruolo.
// Con Supabase l'ultima copia dei dati resta anche sul dispositivo, così offline si consulta tutto in lettura.
import { reactive } from 'vue';
import { backend, TABELLE, nuovoId, chiave } from './backend.js';

export const db = reactive(Object.fromEntries(TABELLE.map(t => [t, []])));

export const stato = reactive({
    pronto: false,
    utente: null,          // { email }
    membro: null,          // riga di "membri" dell'utente, se è registrato
    errore: '',
    modo: backend.modo,    // 'supabase' | 'prova' | 'backup'
    backup: null,          // { creato, autore } quando si consulta un backup
    copiaDel: null         // data della copia locale in uso quando il server non risponde
});

export const puoModificare = () => stato.membro?.ruolo === 'editor' && !stato.copiaDel;

const CHIAVE_COPIA = 'modellini.copia';
let smettiDiAscoltare = null;

export async function avvia() {
    try {
        stato.utente = await backend.sessione();
        if (stato.utente) await caricaTutto();
    } catch (e) {
        stato.errore = e.message;
    } finally {
        stato.pronto = true;
    }
}

export async function caricaTutto() {
    const risultati = await Promise.allSettled(TABELLE.map(t => backend.leggi(t)));
    const falliti = risultati.some(r => r.status === 'rejected');
    if (falliti && backend.modo === 'supabase' && usaCopiaLocale()) return;
    TABELLE.forEach((t, i) => { db[t] = risultati[i].status === 'fulfilled' ? risultati[i].value : []; });
    stato.copiaDel = null;
    aggiornaMembro();
    if (backend.modo === 'supabase' && !falliti) salvaCopiaLocale();
    smettiDiAscoltare?.();
    smettiDiAscoltare = backend.ascolta(aggiornaTabella);
}

function aggiornaMembro() {
    stato.membro = db.membri.find(m => m.email.toLowerCase() === stato.utente?.email) ?? null;
}

function salvaCopiaLocale() {
    try { localStorage.setItem(CHIAVE_COPIA, JSON.stringify({ momento: new Date().toISOString(), email: stato.utente?.email, tabelle: db })); }
    catch (e) { console.warn('Copia locale non salvata', e); }
}

/// Senza rete: si usano i dati dell'ultimo caricamento riuscito (solo se sono dello stesso utente).
function usaCopiaLocale() {
    try {
        const copia = JSON.parse(localStorage.getItem(CHIAVE_COPIA) || 'null');
        if (!copia || copia.email !== stato.utente?.email) return false;
        TABELLE.forEach(t => { db[t] = copia.tabelle[t] ?? []; });
        stato.copiaDel = new Date(copia.momento);
        aggiornaMembro();
        return true;
    } catch { return false; }
}

/// Ricarica una tabella (es. dopo una modifica fatta da un'altra persona).
export async function aggiornaTabella(tabella) {
    try {
        db[tabella] = await backend.leggi(tabella);
        if (tabella === 'membri') aggiornaMembro();
        if (backend.modo === 'supabase') salvaCopiaLocale();
    } catch (e) {
        console.warn(e);
    }
}

/// Salva (crea o aggiorna) una riga e aggiorna subito i dati locali.
export async function salva(tabella, riga) {
    const record = { ...riga };
    if (tabella !== 'membri' && !record.id) record.id = nuovoId();
    const salvata = await backend.salva(tabella, record);
    const k = chiave(tabella);
    const indice = db[tabella].findIndex(r => r[k] === salvata[k]);
    if (indice >= 0) db[tabella][indice] = salvata; else db[tabella].push(salvata);
    return salvata;
}

export async function salvaMolti(tabella, righe) {
    const salvate = await backend.salvaMolti(tabella, righe);
    await aggiornaTabella(tabella);
    return salvate;
}

export async function elimina(tabella, id) {
    await backend.elimina(tabella, id);
    const k = chiave(tabella);
    db[tabella] = db[tabella].filter(r => r[k] !== id);
}

// ---- Foto -------------------------------------------------------------
// Ogni foto è salvata due volte: "foto/…" (grande) e "miniature/…" (piccola, per gli elenchi).
export const miniatura = percorso => percorso?.replace(/^foto\//, 'miniature/') ?? '';

const CACHE_FOTO = 'modellini-foto';
const urlFoto_ = new Map();

/// Indirizzo da mettere in <img> per una foto. Con Supabase la foto si scarica una volta e resta sul dispositivo
/// (si vede anche offline e non si riscarica a ogni apertura); in prova e nei backup arriva direttamente.
export function urlFoto(percorso) {
    if (!percorso) return Promise.resolve('');
    if (!urlFoto_.has(percorso)) {
        const promessa = (backend.modo === 'supabase' && 'caches' in window ? fotoDaCache(percorso) : backend.url(percorso))
            .catch(e => { urlFoto_.delete(percorso); console.warn(e); return ''; });
        urlFoto_.set(percorso, promessa);
    }
    return urlFoto_.get(percorso);
}

async function fotoDaCache(percorso) {
    const cache = await caches.open(CACHE_FOTO);
    const indirizzo = new URL(`./__foto/${encodeURIComponent(percorso)}`, location.href).href;
    let risposta = await cache.match(indirizzo);
    if (!risposta) {
        const blob = await backend.scaricaFile(percorso);
        await cache.put(indirizzo, new Response(blob, { headers: { 'Content-Type': blob.type || 'image/jpeg' } }));
        risposta = await cache.match(indirizzo);
    }
    return URL.createObjectURL(await risposta.blob());
}

/// Carica una foto già preparata ({ grande, piccola } come Blob JPEG) e restituisce il percorso della grande.
export async function caricaFoto({ grande, piccola }, nome = 'foto') {
    const pulito = nome.normalize('NFD').replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '_').slice(0, 40) || 'foto';
    const percorso = `foto/${nuovoId()}-${pulito}.jpg`;
    const tipo = { type: 'image/jpeg' };
    await backend.carica(new File([piccola], 'miniatura.jpg', tipo), miniatura(percorso));
    await backend.carica(new File([grande], 'foto.jpg', tipo), percorso);
    return percorso;
}

export async function rimuoviFoto(percorso) {
    await backend.rimuoviFile([percorso, miniatura(percorso)]);
    urlFoto_.delete(percorso); urlFoto_.delete(miniatura(percorso));
    if ('caches' in window) {
        const cache = await caches.open(CACHE_FOTO);
        for (const p of [percorso, miniatura(percorso)]) await cache.delete(new URL(`./__foto/${encodeURIComponent(p)}`, location.href).href);
    }
}

// ---- Accesso ----------------------------------------------------------
export async function inviaCodice(email) {
    await backend.inviaCodice(email.trim().toLowerCase());
}

export async function verificaCodice(email, codice) {
    await backend.verificaCodice(email.trim().toLowerCase(), codice.trim());
    stato.utente = await backend.sessione();
    await caricaTutto();
}

export async function esci() {
    smettiDiAscoltare?.();
    await backend.esci();
    // Uscendo non restano sul dispositivo né i dati né le foto.
    localStorage.removeItem(CHIAVE_COPIA);
    if ('caches' in window) await caches.delete(CACHE_FOTO);
    stato.utente = null;
    stato.membro = null;
    TABELLE.forEach(t => { db[t] = []; });
}

// Ricarica tutto quando l'app torna in primo piano (le web app su iPad restano "congelate").
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && stato.utente && stato.modo === 'supabase') caricaTutto();
});
