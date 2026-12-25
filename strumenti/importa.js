// Importazione una tantum dei dati dell'Excel (preparati da prepara-importazione.py) nel database dell'app.
// Usa gli stessi moduli della web app, quindi la stessa sessione e le stesse regole: serve essere editor.
import { backend } from '../web/js/backend.js';
import { db, stato, avvia, puoModificare, salva, salvaMolti, miniatura } from '../web/js/store.js';
import { preparaFoto } from '../web/js/immagini.js';
import { leggiZip } from '../web/js/zip.js';

const $ = id => document.getElementById(id);
const registro = (testo, errore = false) => {
    const riga = document.createElement('div');
    riga.textContent = testo;
    if (errore) riga.className = 'errore';
    $('registro').append(riga);
    $('registro').scrollTop = $('registro').scrollHeight;
};

const TIPI = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp' };
const PARALLELI = 3;   // modellini preparati insieme: abbastanza per andare veloci senza saturare la rete

await avvia();
if (!stato.utente) {
    $('utente').innerHTML = 'Non hai fatto l’accesso. Apri prima <a href="../web/">l’app</a> da questo stesso indirizzo, entra con la tua email e torna qui.';
} else if (!puoModificare()) {
    $('utente').textContent = `Sei collegato come ${stato.utente.email}, ma non puoi modificare: serve il ruolo “Può modificare”.`;
} else {
    $('utente').textContent = `Collegato come ${stato.utente.email} (${backend.modo === 'prova' ? 'modalità prova' : 'Supabase'}). ` +
        `Ora nel database: ${db.modellini.length} modellini, ${db.desideri.length} desideri.`;
    $('file').disabled = false;
    $('file').addEventListener('change', () => { $('avvia').disabled = !$('file').files.length; });
    $('avvia').addEventListener('click', () => importa($('file').files[0]));
}

async function importa(file) {
    $('avvia').disabled = $('file').disabled = true;
    const errori = [];
    try {
        const voci = await leggiZip(file);
        if (!voci.has('dati.json')) throw new Error('Nello ZIP manca dati.json: non è un file di importazione.');
        const dati = JSON.parse(await voci.get('dati.json').testo());
        if (dati.app !== 'Modellini-importazione') throw new Error('Questo ZIP non è un file di importazione dei Modellini.');
        registro(`File del ${dati.creato} (da ${dati.origine}): ${dati.modellini.length} modellini, ${dati.desideri.length} desideri.`);

        // Legenda dei gruppi (cod → descrizione), una sola riga in "impostazioni".
        const esistente = db.impostazioni.find(r => r.chiave === 'gruppi');
        await salva('impostazioni', { ...(esistente?.id ? { id: esistente.id } : {}), chiave: 'gruppi', valore: dati.gruppi });
        registro(`Legenda dei gruppi: ${Object.keys(dati.gruppi).length} voci.`);

        await salvaMolti('desideri', dati.desideri);
        registro(`Desideri: ${dati.desideri.length}.`);

        // Modellini: prima le foto, poi la riga, così un'interruzione non lascia righe con foto mancanti.
        let fatti = 0, fotoCaricate = 0;
        $('avanzamento').max = dati.modellini.length;
        const coda = [...dati.modellini];
        const lavora = async () => {
            for (let m; (m = coda.shift()); ) {
                try { const caricate = await importaModellino(m, voci); fotoCaricate += caricate; }
                catch (e) { errori.push(`n° ${m.numero}: ${e.message}`); registro(`n° ${m.numero}: ${e.message}`, true); }
                fatti++;
                $('avanzamento').value = fatti;
                $('stato').textContent = `${fatti} di ${dati.modellini.length} modellini · ${fotoCaricate} foto caricate`;
            }
        };
        await Promise.all(Array.from({ length: PARALLELI }, lavora));
        registro(`Modellini: ${fatti - errori.length} salvati, ${fotoCaricate} foto caricate.`);
        registro(errori.length ? `Da rivedere: ${errori.length} (ripeti l’importazione per riprovare solo quelli).` : 'Fatto, senza errori.', errori.length > 0);
    } catch (e) {
        registro(e.message, true);
    } finally {
        $('avvia').disabled = $('file').disabled = false;
    }
}

/// Salva un modellino con le sue foto. Le foto hanno un percorso fisso (foto/<id>-1.jpg…), quindi ripetendo
/// l'importazione quelle già presenti non si ricaricano. Le foto aggiunte poi dall'app restano, in coda.
async function importaModellino(m, voci) {
    const { foto_file: fileFoto = [], ...campi } = m;
    const esistente = db.modellini.find(r => r.id === m.id);
    const giaPresenti = new Set(esistente?.foto ?? []);
    const percorsi = [];
    let caricate = 0;
    for (const [i, nome] of fileFoto.entries()) {
        const percorso = `foto/${m.id}-${i + 1}.jpg`;
        if (!giaPresenti.has(percorso)) {
            const voce = voci.get(nome);
            if (!voce) throw new Error(`foto ${nome} mancante nello ZIP`);
            const estensione = nome.split('.').pop().toLowerCase();
            const originale = new File([await voce.blob()], nome.split('/').pop(), { type: TIPI[estensione] ?? 'image/jpeg' });
            const { grande, piccola } = await preparaFoto(originale);
            const tipo = { type: 'image/jpeg' };
            await backend.carica(new File([piccola], 'miniatura.jpg', tipo), miniatura(percorso));
            await backend.carica(new File([grande], 'foto.jpg', tipo), percorso);
            caricate++;
        }
        percorsi.push(percorso);
    }
    const altre = [...giaPresenti].filter(p => !percorsi.includes(p));
    await salva('modellini', { ...campi, foto: [...percorsi, ...altre] });
    return caricate;
}
