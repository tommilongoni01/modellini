// Dati INVENTATI per la modalità prova (config.js vuoto): servono solo a vedere come funziona l'app.
// Numeri, codici e note sono di fantasia; nessun dato della collezione vera.
import { salva, salvaMolti } from './store.js';
import { nuovoModellino } from './logic.js';

const ESEMPI = [
    // numero, casa, posto, cod, marca, modello, tipo, versione, genere, colore, anno, scala, produttore, codice, tiratura, extra
    ['1', 'Dolonne', '1', 'N1', 'Porsche', '911', '993', 'Turbo', 'stradale', 'Argento', 1996, '1:43', 'Minichamps', 'PROVA-0001', '', { scatola: true }],
    ['2', 'Dolonne', '1', 'N2', 'Porsche', '911', '964', 'Carrera 2', 'stradale', 'Rosso indiano', 1990, '1:43', 'Schuco', 'PROVA-0002', '', {}],
    ['3', 'Dolonne', '1', 'N2', 'Porsche', '911', '992', 'Carrera S', 'stradale', 'Blu genziana', 2020, '1:43', 'Spark', 'PROVA-0003', '120/500', { scatola: true }],
    ['3A', 'Dolonne', '1', 'N2', 'Porsche', '911', '992', 'Carrera S', 'stradale', 'Blu genziana – cerchi neri', 2020, '1:43', 'Spark', 'PROVA-0003', '', { modificata: true, note: 'Cerchi sostituiti (esempio)' }],
    ['4', 'Dolonne', '2', 'F', 'Porsche', '911', '997', 'Carrera GTS', 'stradale', 'Bianco', 2011, '1:43', 'Minichamps', 'PROVA-0004', '', { scatola: true }],
    ['5', 'Dolonne', '2', 'F', 'Porsche', '911', '991', 'Carrera 4 GTS', 'stradale', 'Nero', 2015, '1:43', 'Schuco', 'PROVA-0005', '1000', {}],
    ['6', 'Dolonne', '2', 'E1', 'Porsche', '911', '997', 'Speedster', 'stradale', 'Verde acqua', 2010, '1:43', 'Minichamps', 'PROVA-0006', '', { natale: true, note: 'Edizione con albero di Natale sul tetto (esempio)' }],
    ['7', 'Dolonne', '3', 'A3', 'Porsche', '911', '991', 'GT3 RS', 'stradale', 'Arancio lava', 2015, '1:43', 'Minichamps', 'PROVA-0007', '0736/2.000', { scatola: true }],
    ['8', 'Dolonne', '3', 'A3', 'Porsche', '911', '996', 'GT3 RS', 'stradale', 'Bianco / rosso', 2003, '1:43', 'Spark', 'PROVA-0008', '', {}],
    ['9', 'Dolonne', '3', 'J', 'Porsche', '911', '991', 'RSR', 'corsa', 'Bianco rosso grigio', 2013, '1:43', 'Spark', 'PROVA-0009', '', { note: 'Livrea di gara inventata · #00' }],
    ['10', 'Dolonne', '3', 'A4', 'Porsche', '911', '992', 'GT3 R', 'corsa', 'Nero carbonio', 2023, '1:43', 'Spark', 'PROVA-0010', '0101/1.111', {}],
    ['11', 'Dolonne', '4', 'A1', 'Porsche', '911', '991.1', 'GT3', 'stradale', 'Giallo', 2014, '1:43', 'Minichamps', 'PROVA-0011', '', { scatola: true }],
    ['12', 'Dolonne', '4', 'A2', 'Porsche', '911', '997.2', 'GT3 Cup', 'corsa', 'Bianco / grigio', 2011, '1:43', 'Minichamps', 'PROVA-0012', '', {}],
    ['13', 'Dolonne', '4', 'D1', 'Porsche', '911', '', 'Carrera RS 2.7', 'stradale', 'Bianco / verde', 1973, '1:43', 'Minichamps', 'PROVA-0013', '1.000/1.973', {
        descrizione: 'Testo di esempio: qui si può scrivere la storia dell’auto vera, anche lunga, che compare in fondo alla scheda del modellino.' }],
    ['14', 'Dolonne', '5', 'I', 'Porsche', '918', '', 'Spyder', 'stradale', 'Argento liquido', 2013, '1:43', 'Minichamps', 'PROVA-0014', '', {}],
    ['15', 'Dolonne', '5', 'K1', 'Porsche', '919', '', 'Hybrid', 'corsa', 'Bianco', 2015, '1:43', 'Spark', 'PROVA-0015', '', {}],
    ['16', 'Dolonne', '5', 'O1', 'Porsche', 'Panamera', '', 'Sport Turismo', 'stradale', 'Blu metallizzato', 2013, '1:43', 'Spark', 'PROVA-0016', '', {}],
    ['17', 'Dolonne', 'scala', 'M1', 'Porsche', 'Cayman', '', 'GT4', 'stradale', 'Giallo', 2015, '1:43', 'Schuco', 'PROVA-0017', '', {}],
    ['18', 'Milano', 'camera', 'P', 'Lancia', 'Delta', '', 'HF Integrale', 'stradale', 'Blu scuro', 1992, '1:43', 'Spark', 'PROVA-0018', '', {}],
    ['19', 'Milano', 'camera', 'P', 'Ferrari', '499P', '', 'Le Mans', 'corsa', 'Rosso / giallo', 2024, '1:43', 'Looksmart', 'PROVA-0019', '', { note: 'Numero di gara inventato' }],
    ['20', 'Milano', 'camera', 'P', 'Audi', 'Quattro', '', 'Sport', 'stradale', 'Rosso', 1984, '1:43', 'Minichamps', 'PROVA-0020', '', {}],
    ['21', 'Milano', 'sala', 'F', 'Porsche', '911', '992', 'Targa 4 GTS', 'stradale', 'Grigio gesso', 2021, '1:18', 'Minichamps', 'PROVA-0021', '', { scatola: true }],
    ['22', 'Milano', 'soppalco', 'P', 'Peugeot', '205', '', 'GTI 1.6', 'stradale', 'Grigio', 1988, '1:18', 'Norev', 'PROVA-0022', '', {}],
    ['23', 'Milano', '', 'P', 'Fiat', '500', '', 'L', 'stradale', 'Azzurro', 1970, '1:24', 'Esempio', 'PROVA-0023', '', {}]
];

export async function inizializzaProva() {
    const righe = ESEMPI.map(([numero, casa, scaffale, cod, marca, modello, tipo, versione, genere, colore, anno, scala, produttore, codice, tiratura, extra]) =>
        nuovoModellino({ numero, casa, scaffale, cod, marca, modello, tipo, versione, genere, colore, anno, scala, produttore, codice, tiratura, ...extra }));
    await salvaMolti('modellini', righe);
    // Legenda delle categorie, inventata come il resto.
    await salva('impostazioni', { chiave: 'gruppi', valore: {
        A1: 'GT3', A2: 'GT3 Cup', A3: 'GT3 RS', A4: 'GT3 R', D1: 'Carrera RS classiche', E1: 'Speedster', F: 'GTS',
        I: '918', J: 'RSR', K1: '919', M1: 'Cayman', N1: 'Turbo', N2: 'Carrera', O1: 'Altre Porsche', P: 'Altre marche'
    } });
}
