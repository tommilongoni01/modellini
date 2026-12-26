// Catalogo: ogni modellino trova posto in Linea → Generazione → Famiglia, come sul sito Porsche
// (911 → 992 → GT3). Si ricava dai campi che ci sono già (marca, modello, tipo, versione, anno, genere),
// quindi non serve compilare nulla: per spostare un modellino basta correggere "Tipo" o "Versione".

const semplice = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/// Linee nell'ordine in cui si mostrano.
export const LINEE = [
    { chiave: '911', nome: '911' },
    { chiave: '718', nome: '718 · Boxster · Cayman' },
    { chiave: 'lemans', nome: 'Le Mans e hypercar' },
    { chiave: 'porsche', nome: 'Altre Porsche' },
    { chiave: 'altre', nome: 'Altre marche' }
];

// 911: generazioni dalla più recente, con gli anni per riconoscere quelle senza "Tipo".
const GENERAZIONI_911 = [
    { chiave: '992', nome: '992', dal: 2019 },
    { chiave: '991', nome: '991', dal: 2012 },
    { chiave: '997', nome: '997', dal: 2005 },
    { chiave: '996', nome: '996', dal: 1998 },
    { chiave: '993', nome: '993', dal: 1994 },
    { chiave: '964', nome: '964', dal: 1989 },
    { chiave: 'classica', nome: 'Classiche (1963–1989)', dal: 1963 },
    { chiave: '', nome: 'Generazione da indicare', dal: 0 }
];

// 911: famiglie come nella gamma Porsche, poi corsa ed elaborate. Vince la prima regola che corrisponde.
const FAMIGLIE_911 = [
    { chiave: 'preparate', nome: 'Elaborate', prova: (v, m, tipo) => /\b(ruf|gemballa|techart)\b/.test(`${tipo} ${v}`) },
    { chiave: 'motorsport', nome: 'Motorsport', prova: (v, m) => m.genere === 'corsa' || /\b(cup|rsr|clubsport|gt1)\b|gt3 r\b|r hybrid/.test(v) },
    { chiave: 'gt2', nome: 'GT2', prova: v => /gt2/.test(v) },
    { chiave: 'gt3', nome: 'GT3', prova: v => /gt3/.test(v) },
    { chiave: 'turbo', nome: 'Turbo', prova: v => /turbo/.test(v) },
    { chiave: 'targa', nome: 'Targa', prova: v => /targa/.test(v) },
    { chiave: 'speciali', nome: 'Edizioni speciali', prova: v => /dakar|sport classic|speedster|s\/t|club coup|\brs\b|^r$|^s$|safari/.test(v) },
    { chiave: 'carrera', nome: 'Carrera', prova: () => true }
];

const GENERAZIONI_718 = [
    { chiave: '982', nome: '982', dal: 2016 },
    { chiave: '981', nome: '981', dal: 2012 },
    { chiave: '987', nome: '987', dal: 2004 },
    { chiave: '986', nome: '986', dal: 1996 },
    { chiave: '', nome: 'Generazione da indicare', dal: 0 }
];

const LE_MANS = ['918', '919', '917', '935', '936', '956', '959', '961', '962', '963', 'carrera gt', 'gt1'];

function perAnno(elenco, anno) {
    if (!anno) return elenco.at(-1);
    return elenco.find(g => g.dal && anno >= g.dal) ?? elenco.at(-1);
}

/// { linea, generazione, famiglia } (ognuna { chiave, nome }) e una chiave per ordinare nel catalogo.
export function categoria(m) {
    const marca = semplice(m.marca), modello = semplice(m.modello), tipo = semplice(m.tipo);
    const versione = semplice(m.versione);
    const linea = chiave => LINEE.find(l => l.chiave === chiave);

    if (marca && marca !== 'porsche') {
        return crea(linea('altre'), { chiave: marca, nome: m.marca.trim() }, null, m);
    }
    if (modello === '911') {
        const g = GENERAZIONI_911.find(g => g.chiave && g.chiave !== 'classica' && tipo.startsWith(g.chiave))
            ?? (/^(930|953|g|f)\b/.test(tipo) ? GENERAZIONI_911.find(g => g.chiave === 'classica') : perAnno(GENERAZIONI_911, m.anno));
        return crea(linea('911'), g, FAMIGLIE_911.find(f => f.prova(versione, m, tipo)), m, GENERAZIONI_911.indexOf(g));
    }
    if (['718', 'cayman', 'boxster'].includes(modello) || tipo === 'cayman') {
        const g = GENERAZIONI_718.find(g => g.chiave && tipo.includes(g.chiave))
            ?? (modello === '718' || tipo === 'cayman' ? GENERAZIONI_718[0] : perAnno(GENERAZIONI_718, m.anno));
        const famiglia = /gt4|spyder/.test(versione) ? { chiave: 'gt4', nome: 'GT4 e Spyder' }
            : (modello === 'boxster' || /boxster/.test(versione)) ? { chiave: 'boxster', nome: 'Boxster' } : { chiave: 'cayman', nome: 'Cayman' };
        return crea(linea('718'), g, famiglia, m, GENERAZIONI_718.indexOf(g));
    }
    const nomeModello = (m.modello || '').trim();
    if (LE_MANS.includes(modello) || LE_MANS.includes(tipo)) {
        return crea(linea('lemans'), { chiave: modello || tipo, nome: nomeModello || m.tipo }, null, m);
    }
    return crea(linea('porsche'), { chiave: modello || 'altro', nome: nomeModello || 'Altri modelli' }, null, m);
}

// Ordine delle famiglie nel catalogo, come la gamma sul sito Porsche (diverso dall'ordine in cui si riconoscono).
const ORDINE_FAMIGLIE = {
    '911': ['carrera', 'targa', 'turbo', 'gt3', 'gt2', 'speciali', 'motorsport', 'preparate'],
    '718': ['cayman', 'boxster', 'gt4']
};

function crea(linea, generazione, famiglia, m, ordineGenerazione = 0) {
    const famiglie = ORDINE_FAMIGLIE[linea.chiave] ?? [];
    return {
        linea, generazione, famiglia,
        ordine: [LINEE.indexOf(linea), ordineGenerazione, generazione.nome, famiglia ? famiglie.indexOf(famiglia.chiave) : 0]
    };
}

/// Confronto per mettere i modellini in ordine di catalogo (linea, generazione, famiglia, poi anno e numero).
export function confrontaCatalogo(a, b) {
    const ca = categoria(a).ordine, cb = categoria(b).ordine;
    for (let i = 0; i < ca.length; i++) {
        if (ca[i] === cb[i]) continue;
        return typeof ca[i] === 'string' ? ca[i].localeCompare(cb[i], 'it', { numeric: true }) : ca[i] - cb[i];
    }
    return (a.anno ?? 9999) - (b.anno ?? 9999) || String(a.numero).localeCompare(String(b.numero), 'it', { numeric: true });
}

/// Le sezioni dividono per generazione e famiglia solo 911 e 718; le altre linee restano intere.
const divisa = c => c.linea.chiave === '911' || c.linea.chiave === '718';

/// Titolo di una sezione del catalogo: "911 · 992 · GT3", "718 · 982 · GT4 e Spyder", "Altre marche".
export function titoloCategoria(c) {
    return divisa(c) ? [c.linea.chiave, c.generazione.nome, c.famiglia?.nome].filter(Boolean).join(' · ') : c.linea.nome;
}

/// Chiave della sezione (stessa linea, generazione e famiglia).
export const chiaveCategoria = c => divisa(c) ? [c.linea.chiave, c.generazione.chiave, c.famiglia?.chiave ?? ''].join('/') : c.linea.chiave;

/// Sezione dell'elenco: una per generazione ("911 · 992"), le famiglie si leggono su ogni riga.
export const titoloSezione = c => divisa(c) ? `${c.linea.chiave} · ${c.generazione.nome}` : c.linea.nome;
export const chiaveSezione = c => divisa(c) ? `${c.linea.chiave}/${c.generazione.chiave}` : c.linea.chiave;
