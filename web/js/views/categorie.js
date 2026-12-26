// Elenco delle categorie da toccare per filtrare: nella barra laterale (schermi larghi) e nel foglio "Categorie".
import { db } from '../store.js';
import { filtroCategorie, elencoCategorie, alternaCategoria, azzeraCategorie } from '../categorie.js';

export const ElencoCategorie = {
    emits: ['scelta'],
    template: `
      <div class="elenco-categorie" role="group" aria-label="Categorie">
        <button type="button" class="voce-categoria" :class="{ attiva: !filtroCategorie.scelte.length }" @click="azzeraCategorie(); $emit('scelta')">
          <span class="codice-categoria tutte">★</span>
          <span class="nome-categoria">Tutte</span>
          <span class="quanti-categoria">{{ db.modellini.length }}</span>
        </button>
        <button v-for="c in categorie" :key="c.codice" type="button" class="voce-categoria"
                :class="{ attiva: filtroCategorie.scelte.includes(c.codice) }" :aria-pressed="filtroCategorie.scelte.includes(c.codice)"
                :title="c.codice ? c.codice + ' = ' + (c.descrizione || 'senza descrizione') : 'Senza categoria'"
                @click="alternaCategoria(c.codice); $emit('scelta')">
          <span class="codice-categoria">{{ c.codice || '–' }}</span>
          <span class="nome-categoria">{{ c.descrizione || 'Categoria ' + c.codice }}</span>
          <span class="quanti-categoria">{{ c.quanti }}</span>
        </button>
      </div>`,
    computed: { categorie() { return elencoCategorie(db.modellini); } },
    methods: { alternaCategoria, azzeraCategorie },
    setup() { return { db, filtroCategorie }; }
};

/// Foglio dal basso con lo stesso elenco (iPhone e iPad in verticale). Si possono scegliere più categorie.
export const FoglioCategorie = {
    components: { ElencoCategorie },
    emits: ['chiudi'],
    template: `
      <Foglio titolo="Categorie" solo-chiudi @annulla="$emit('chiudi')">
        <p class="nota-categorie">Tocca una o più categorie per vedere solo quei modellini.</p>
        <ElencoCategorie class="in-foglio"/>
      </Foglio>`
};
