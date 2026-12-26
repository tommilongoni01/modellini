// Statistiche della collezione: numeri principali e barre orizzontali (una sola serie per grafico,
// col colore dell'app e il numero scritto accanto a ogni barra, così si leggono anche senza colori).
import { db } from '../store.js';
import * as L from '../logic.js';
import * as C from '../catalogo.js';

/// Conta per chiave mantenendo l'ordine di comparsa: [{ nome, valore }].
function conta(modellini, chiave) {
    const mappa = new Map();
    for (const m of modellini) {
        const k = chiave(m);
        if (k === null || k === undefined || k === '') continue;
        mappa.set(k, (mappa.get(k) ?? 0) + 1);
    }
    return [...mappa].map(([nome, valore]) => ({ nome, valore }));
}

/// I primi n per valore, il resto riunito in "Altri".
function principali(voci, n) {
    const ordinate = [...voci].sort((a, b) => b.valore - a.valore || String(a.nome).localeCompare(b.nome, 'it'));
    if (ordinate.length <= n + 1) return ordinate;
    const altri = ordinate.slice(n).reduce((s, v) => s + v.valore, 0);
    return [...ordinate.slice(0, n), { nome: `Altri (${ordinate.length - n})`, valore: altri, altri: true }];
}

const Barre = {
    props: { voci: Array },
    template: `
      <div class="barre" role="table">
        <div v-for="v in voci" :key="v.nome" class="barra-riga" role="row" :title="v.nome + ': ' + v.valore">
          <span class="barra-nome" role="cell">{{ v.nome }}</span>
          <span class="barra-traccia" role="cell"><span class="barra-piena" :class="{ altri: v.altri }" :style="{ width: (v.valore / massimo * 100) + '%' }"></span></span>
          <span class="barra-valore" role="cell">{{ v.valore }}</span>
        </div>
      </div>`,
    computed: { massimo() { return Math.max(1, ...this.voci.map(v => v.valore)); } }
};

export const Statistiche = {
    components: { Barre },
    template: `
      <Pagina titolo="Statistiche" grande :sottotitolo="sottotitolo">
        <div class="filtri">
          <div class="segmenti" role="group" aria-label="Casa">
            <button v-for="c in sceltaCase" :key="c.valore" type="button" :class="{ attivo: casa === c.valore }" @click="casa = c.valore">{{ c.nome }}</button>
          </div>
        </div>

        <Vuoto v-if="!modellini.length" icona="grafico" titolo="Nessun modellino" testo="Le statistiche compariranno quando ci sarà qualche modellino."/>
        <template v-else>
          <div class="riquadri-numeri">
            <div v-for="r in riquadri" :key="r.nome" class="riquadro-numero">
              <strong>{{ r.valore }}</strong><span>{{ r.nome }}</span><small v-if="r.nota">{{ r.nota }}</small>
            </div>
          </div>

          <Gruppo titolo="Per generazione" nota="In ordine di catalogo, dalla più recente." nota-sempre><Barre :voci="perGenerazione"/></Gruppo>
          <Gruppo v-if="famiglie911.length" titolo="911 per famiglia"><Barre :voci="famiglie911"/></Gruppo>
          <Gruppo titolo="Anno dell’auto" nota="Per decennio, dall’auto più vecchia." nota-sempre><Barre :voci="perDecennio"/></Gruppo>
          <Gruppo titolo="Produttori"><Barre :voci="produttori"/></Gruppo>
          <Gruppo titolo="Marche"><Barre :voci="marche"/></Gruppo>
          <Gruppo titolo="Scale"><Barre :voci="scale"/></Gruppo>
          <Gruppo titolo="Stradali e da corsa"><Barre :voci="generi"/></Gruppo>
        </template>
      </Pagina>`,
    data() { return { casa: 'tutte' }; },
    computed: {
        sceltaCase() { return [{ valore: 'tutte', nome: 'Tutte' }, ...L.CASE]; },
        modellini() { return this.casa === 'tutte' ? db.modellini : db.modellini.filter(m => m.casa === this.casa); },
        sottotitolo() { return this.modellini.length ? `${this.modellini.length} modellini` : ''; },
        riquadri() {
            const m = this.modellini, n = m.length || 1;
            const percento = k => `${Math.round(k / n * 100)}%`;
            const conFoto = m.filter(x => x.foto?.length).length, conScatola = m.filter(x => x.scatola).length;
            const anni = m.map(x => x.anno).filter(Boolean);
            const porsche = m.filter(x => /porsche/i.test(x.marca ?? '')).length;
            const riquadri = [
                { nome: 'Modellini', valore: m.length },
                { nome: 'Porsche', valore: porsche, nota: percento(porsche) },
                { nome: 'Con foto', valore: conFoto, nota: percento(conFoto) },
                { nome: 'Con scatola', valore: conScatola, nota: percento(conScatola) },
                { nome: 'Limitati', valore: m.filter(x => x.tiratura).length },
                { nome: 'Auto più vecchia', valore: anni.length ? Math.min(...anni) : '–' }
            ];
            if (this.casa === 'tutte') riquadri.splice(1, 0, ...L.CASE.map(c => ({ nome: c.nome, valore: db.modellini.filter(x => x.casa === c.valore).length })));
            return riquadri;
        },
        perGenerazione() {
            const ordinati = [...this.modellini].sort(C.confrontaCatalogo);
            return conta(ordinati, m => C.titoloSezione(C.categoria(m)));
        },
        famiglie911() {
            const voci = conta(this.modellini.filter(m => C.categoria(m).linea.chiave === '911'), m => C.categoria(m).famiglia?.nome);
            return voci.sort((a, b) => b.valore - a.valore);
        },
        perDecennio() {
            const voci = conta(this.modellini.filter(m => m.anno), m => Math.floor(m.anno / 10) * 10);
            voci.sort((a, b) => a.nome - b.nome);
            const senza = this.modellini.filter(m => !m.anno).length;
            return [...voci.map(v => ({ ...v, nome: `Anni ${v.nome}` })), ...(senza ? [{ nome: 'Anno non indicato', valore: senza, altri: true }] : [])];
        },
        produttori() { return principali(conta(this.modellini, m => m.produttore?.trim()), 8); },
        marche() { return principali(conta(this.modellini, m => m.marca?.trim()), 8); },
        scale() { return principali(conta(this.modellini, m => m.scala?.trim()), 5); },
        generi() {
            return conta(this.modellini, m => m.genere === 'corsa' ? 'Da corsa' : m.genere === 'stradale' ? 'Stradali' : 'Non indicato')
                .sort((a, b) => b.valore - a.valore);
        }
    }
};
