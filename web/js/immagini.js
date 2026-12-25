// Foto ridotte prima del caricamento: quelle dell'iPhone pesano 3–5 MB, qui diventano circa 300 KB (grande)
// e 20 KB (miniatura per gli elenchi). Così lo spazio gratuito di Supabase (1 GB) basta per migliaia di foto.

const LATO_GRANDE = 1600, LATO_PICCOLA = 240;

async function disegna(sorgente, lato, qualita) {
    const scala = Math.min(1, lato / Math.max(sorgente.width, sorgente.height));
    const tela = document.createElement('canvas');
    tela.width = Math.round(sorgente.width * scala);
    tela.height = Math.round(sorgente.height * scala);
    const ctx = tela.getContext('2d');
    ctx.fillStyle = '#fff';                       // le PNG trasparenti diventano su fondo bianco
    ctx.fillRect(0, 0, tela.width, tela.height);
    ctx.drawImage(sorgente, 0, 0, tela.width, tela.height);
    return new Promise((ok, ko) => tela.toBlob(b => b ? ok(b) : ko(new Error('Foto non convertita')), 'image/jpeg', qualita));
}

/// File scelto dall'utente → { grande, piccola } in JPEG, già ruotati secondo la fotocamera.
export async function preparaFoto(file) {
    if (!file.type.startsWith('image/') && !/\.(heic|heif|jpe?g|png|webp)$/i.test(file.name)) throw new Error('Il file scelto non è una foto.');
    let sorgente;
    try { sorgente = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch { throw new Error('Questo formato di foto non si apre qui. Prova a sceglierla dalla libreria Foto.'); }
    try {
        return { grande: await disegna(sorgente, LATO_GRANDE, 0.85), piccola: await disegna(sorgente, LATO_PICCOLA, 0.8) };
    } finally {
        sorgente.close?.();
    }
}
