// Formati in italiano.
const formatoNumero = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2, useGrouping: 'always' });
export const numero = v => formatoNumero.format(Number(v) || 0);

/// Legge un numero scritto con la virgola o con il punto. Restituisce null se vuoto.
export function leggiNumero(testo) {
    if (testo === null || testo === undefined) return null;
    const pulito = String(testo).trim().replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
    if (pulito === '' || pulito === '-') return null;
    const valore = Number(pulito);
    return Number.isFinite(valore) ? valore : null;
}

/// Numero da mostrare in un campo di testo modificabile.
export const numeroCampo = v => (v === null || v === undefined || v === '') ? '' : String(v).replace('.', ',');

// Spazi unificatori nelle date: "10 gen 2027" non si spezza a fine riga.
const unisci = t => t.replace(/ /g, ' ');
const fDataBreve = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });
const fDataBreveAnno = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' });
const fDataOra = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/// "9 dic" (con l'anno solo se non è quest'anno).
export const dataBreve = v => {
    if (!v) return '–';
    const d = new Date(v);
    return unisci((d.getFullYear() === new Date().getFullYear() ? fDataBreveAnno : fDataBreve).format(d));
};
export const dataOra = v => v ? fDataOra.format(new Date(v)) : '–';
export const giorniTrascorsi = v => Math.floor((Date.now() - new Date(v)) / 86_400_000);

export function dimensioneFile(byte) {
    if (!byte) return '';
    if (byte < 1024 * 1024) return `${numero(Math.max(1, Math.round(byte / 1024)))} KB`;
    return `${numero(Math.round(byte / 104857.6) / 10)} MB`;
}
