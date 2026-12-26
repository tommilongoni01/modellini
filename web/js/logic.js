// Calcoli sui modellini (nomi, ordinamenti, gruppi, ricerca), senza interfaccia.

export const CASE = [
    { valore: 'Dolonne', nome: 'Dolonne', breve: 'D' },
    { valore: 'Milano', nome: 'Milano', breve: 'M' }
];

export const GENERI = [
    { valore: 'stradale', nome: 'Stradale' },
    { valore: 'corsa', nome: 'Corsa' }
];

export const SCALE = ['1:43', '1:18', '1:24', '1:64', '1:87', '1:12'];

/// Posti dove stanno i modellini, nell'ordine in cui si mostrano: prima gli scaffali numerati, poi le stanze.
export const POSTI = ['1', '2', '3', '4', '5', 'sala', 'camera', 'libreria', 'scala', 'soppalco'];

/// "Scaffale 3", "Camera", "Senza posto".
export function nomePosto(posto) {
    if (!posto) return 'Senza posto';
    if (/^\d+$/.test(posto)) return `Scaffale ${posto}`;
    return posto.charAt(0).toUpperCase() + posto.slice(1);
}

/// Nome principale: marca, modello, tipo tra parentesi e versione → "Porsche 911 (997.2) GT3 RS".
export function nomeModellino(m) {
    const tipo = m.tipo ? `(${m.tipo})` : '';
    return [m.marca, m.modello, tipo, m.versione].map(t => (t ?? '').toString().trim()).filter(Boolean).join(' ') || 'Senza nome';
}

/// Riga di dettaglio sotto il nome: scala, produttore e colore.
export function dettaglioModellino(m) {
    return [m.scala, m.produttore, m.colore].map(t => (t ?? '').trim()).filter(Boolean).join(' · ');
}

/// Ordine "naturale" dei numeri di collezione: 2 < 10 < 42 < 42A < 42B < 43.
export function confrontaNumeri(a, b) {
    const pa = /^(\d*)(.*)$/.exec(String(a ?? '').trim()), pb = /^(\d*)(.*)$/.exec(String(b ?? '').trim());
    const na = pa[1] === '' ? Infinity : Number(pa[1]), nb = pb[1] === '' ? Infinity : Number(pb[1]);
    return na !== nb ? na - nb : pa[2].localeCompare(pb[2], 'it');
}

function confrontaPosti(a, b) {
    const ia = POSTI.indexOf(a), ib = POSTI.indexOf(b);
    if (!a || !b) return !a - !b;                       // "Senza posto" in fondo
    if (ia >= 0 || ib >= 0) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    return a.localeCompare(b, 'it');
}

/// Sezioni dell'elenco per scaffale: [{ chiave, titolo, modellini }].
export function raggruppa(modellini) {
    const gruppi = new Map();
    for (const m of modellini) {
        const k = m.scaffale?.trim() ?? '';
        if (!gruppi.has(k)) gruppi.set(k, []);
        gruppi.get(k).push(m);
    }
    const chiavi = [...gruppi.keys()].sort(confrontaPosti);
    return chiavi.map(k => ({
        chiave: k,
        titolo: nomePosto(k),
        modellini: gruppi.get(k).sort((a, b) => confrontaNumeri(a.numero, b.numero))
    }));
}

// Ricerca senza badare a maiuscole e accenti ("coupè" trova "Coupe").
const semplifica = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const parole = t => semplifica(t).split(/[^a-z0-9]+/).filter(Boolean);
const CAMPI_RICERCA = ['numero', 'marca', 'modello', 'tipo', 'versione', 'colore', 'anno', 'scala', 'produttore', 'codice', 'note', 'tiratura'];

/// Ogni parola scritta deve essere l'inizio di una parola del modellino: "gt3 rs" trova le GT3 RS (e RSR),
/// ma non ogni GT3 solo perché "Porsche" contiene "rs". "997.2" cerca 997 e 2, "1:18" cerca 1 e 18.
export function cerca(modellini, testo) {
    const cercate = parole(testo);
    if (!cercate.length) return modellini;
    return modellini.filter(m => {
        const sue = CAMPI_RICERCA.flatMap(c => parole(m[c]));
        return cercate.every(p => sue.some(w => w.startsWith(p)));
    });
}

/// Valori già usati in un campo, dal più frequente: suggerimenti mentre si scrive (marche, produttori, colori…).
export function valoriUsati(modellini, campo) {
    const conta = new Map();
    for (const m of modellini) {
        const v = (m[campo] ?? '').toString().trim();
        if (v) conta.set(v, (conta.get(v) ?? 0) + 1);
    }
    return [...conta.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'it')).map(([v]) => v);
}

/// Modellino vuoto, con tutte le colonne della tabella (vedi supabase/schema.sql).
export function nuovoModellino(base = {}) {
    return {
        numero: '', casa: 'Dolonne', scaffale: '', cod: '', marca: '', modello: '', tipo: '', versione: '', genere: 'stradale',
        colore: '', anno: null, scala: '1:43', produttore: '', codice: '', tiratura: '', natale: false, scatola: false,
        modificata: false, note: '', descrizione: '', foto: [], ...base
    };
}

/// Prossimo numero libero di collezione (il più alto + 1).
export function prossimoNumero(modellini) {
    const massimo = Math.max(0, ...modellini.map(m => parseInt(m.numero, 10)).filter(Number.isFinite));
    return String(massimo + 1);
}

/// Codici confrontati senza spazi, trattini, punti e maiuscole: "WAP0200200B" trova "WAP 020 020 0B".
export const codiceSemplice = t => semplifica(t).replace(/[^a-z0-9]/g, '');

/// "Ce l'ho già?": modellini che corrispondono alle parole scritte oppure al codice (anche scritto attaccato).
export function cercaOvunque(modellini, testo) {
    const codice = codiceSemplice(testo);
    const perParole = new Set(cerca(modellini, testo));
    return modellini.filter(m => perParole.has(m) || (codice.length >= 4 && codiceSemplice(m.codice).includes(codice)));
}

/// Stessa ricerca sui desideri (titolo, codice, note).
export function cercaDesideri(desideri, testo) {
    const cercate = parole(testo), codice = codiceSemplice(testo);
    if (!cercate.length) return [];
    return desideri.filter(d => {
        const sue = ['titolo', 'codice', 'note'].flatMap(c => parole(d[c]));
        return cercate.every(p => sue.some(w => w.startsWith(p)))
            || (codice.length >= 4 && [d.codice, d.titolo].some(t => codiceSemplice(t).includes(codice)));
    });
}
