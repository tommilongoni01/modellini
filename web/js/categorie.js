// Categorie della collezione (A1, A2… P), con la descrizione della legenda (A1 = 911 GT3 / touring).
// Si scelgono nella barra laterale o dal pulsante "Categorie" e filtrano l'elenco e la vetrina.
import { reactive, watch } from 'vue';
import { db } from './store.js';

const CHIAVE = 'modellini.categorie';

/// Categorie scelte per il filtro (vuoto = tutte). '' vuol dire "senza categoria".
export const filtroCategorie = reactive({ scelte: leggi() });

function leggi() {
    try { const v = JSON.parse(localStorage.getItem(CHIAVE) || '[]'); return Array.isArray(v) ? v : []; }
    catch { return []; }
}
watch(() => [...filtroCategorie.scelte], v => localStorage.setItem(CHIAVE, JSON.stringify(v)));

const codice = m => (m.cod ?? '').trim();

/// Voce speciale del filtro: i modellini segnati come edizione di Natale (Xmas).
export const NATALE = '__natale';
const appartiene = (m, scelta) => scelta === NATALE ? !!m.natale : codice(m) === scelta;

/// Legenda salvata nelle impostazioni: { A1: '911 GT3 / touring', … }.
export const legenda = () => db.impostazioni.find(r => r.chiave === 'gruppi')?.valore ?? {};

/// Descrizione di una categoria ("911 GT3 / touring"), vuota se non è nella legenda.
export const descrizione = cod => (cod ? legenda()[cod] : 'Senza categoria') ?? '';

/// "A1 · 911 GT3 / touring" (o solo "A1" se manca la descrizione).
export const nomeCategoria = cod => cod === NATALE ? 'Xmas' : cod ? [cod, legenda()[cod]].filter(Boolean).join(' · ') : 'Senza categoria';

/// Tutte le categorie (della legenda e quelle usate), in ordine A1, A2… P, con quanti modellini hanno.
export function elencoCategorie(modellini) {
    const quanti = new Map();
    for (const m of modellini) quanti.set(codice(m), (quanti.get(codice(m)) ?? 0) + 1);
    const codici = new Set([...Object.keys(legenda()), ...quanti.keys()].filter(Boolean));
    const elenco = [...codici].sort((a, b) => a.localeCompare(b, 'it', { numeric: true }))
        .map(c => ({ codice: c, descrizione: legenda()[c] ?? '', quanti: quanti.get(c) ?? 0 }));
    if (quanti.get('')) elenco.push({ codice: '', descrizione: 'Senza categoria', quanti: quanti.get('') });
    return elenco;
}

/// Solo i modellini delle categorie scelte (tutti se non ne è scelta nessuna).
export function filtraCategorie(modellini) {
    const scelte = filtroCategorie.scelte;
    return scelte.length ? modellini.filter(m => scelte.some(s => appartiene(m, s))) : modellini;
}

export function alternaCategoria(cod) {
    const i = filtroCategorie.scelte.indexOf(cod);
    if (i >= 0) filtroCategorie.scelte.splice(i, 1); else filtroCategorie.scelte.push(cod);
}

export function azzeraCategorie() { filtroCategorie.scelte.splice(0); }
