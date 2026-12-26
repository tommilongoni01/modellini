// Icone SVG semplici in stile SF Symbols (tratto arrotondato, 24×24).
const P = {
    auto: '<path d="M3 16v-3.2l2.2-4.6A2 2 0 0 1 7 7h10a2 2 0 0 1 1.8 1.2l2.2 4.6V16a1 1 0 0 1-1 1h-1"/><path d="M6 17H4a1 1 0 0 1-1-1M9 17h6"/><circle cx="7.5" cy="17" r="1.8"/><circle cx="16.5" cy="17" r="1.8"/><path d="M4 12.5h16"/>',
    bandieraScacchi: '<path d="M5 21V4M5 4h14v9H5"/><path d="M5 4h3.5v3H5zM12 4h3.5v3H12zM8.5 7H12v3H8.5zM15.5 7H19v3h-3.5zM5 10h3.5v3H5zM12 10h3.5v3H12z" fill="currentColor" stroke="none"/>',
    grafico: '<path d="M4 20h16"/><rect x="5" y="11" width="3" height="6" rx="1"/><rect x="10.5" y="5" width="3" height="12" rx="1"/><rect x="16" y="8" width="3" height="9" rx="1"/>',
    vetrina: '<rect x="7" y="4" width="10" height="13" rx="2"/><path d="M3.5 7v7M20.5 7v7M9 20.5h6"/>',
    scaffale: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18"/>',
    scatola: '<path d="M3 7 12 3l9 4v10l-9 4-9-4z"/><path d="m3 7 9 4 9-4M12 11v10"/>',
    stella: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
    regalo: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13"/><path d="M12 8c-1.5-3-5-4-5-1.5S10 8 12 8zM12 8c1.5-3 5-4 5-1.5S14 8 12 8z"/>',
    matita: '<path d="M4 20h4L20 8l-4-4L4 16z"/><path d="m14 6 4 4"/>',
    casa: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    lista: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>',
    cestino: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    piu: '<path d="M12 5v14M5 12h14"/>',
    avviso: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    spuntaCerchio: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/>',
    orologio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    persona: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    persone: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 13.5a7 7 0 0 1 4 6.5"/>',
    ingranaggio: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    ricerca: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    indietro: '<path d="m15 5-7 7 7 7"/>',
    avanti: '<path d="m9 5 7 7-7 7"/>',
    chiudi: '<path d="M6 6l12 12M18 6 6 18"/>',
    foto: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-8 8"/>',
    libro: '<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2V5z"/><path d="M6 19h12v2H6"/>',
    importa: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    esci: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6L11.5 7"/><path d="M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1.5-1.5"/>'
};

export function svg(nome, dimensione = 22) {
    return `<svg width="${dimensione}" height="${dimensione}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[nome] ?? P.lista}</svg>`;
}
