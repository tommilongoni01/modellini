// Avvio della web app Modellini.
import { createApp, computed, ref } from 'vue';
import { componenti } from './components.js';
import { db, stato, avvia, puoModificare, caricaTutto } from './store.js';
import { nav, pila, cambiaScheda, SCHEDE } from './nav.js';
import { Accesso, NonAutorizzato } from './views/accesso.js';
import * as collezione from './views/collezione.js';
import * as impostazioni from './views/impostazioni.js';
import { Vetrina } from './views/vetrina.js';
import { Cerca } from './views/cerca.js';
import { Statistiche } from './views/statistiche.js';
import { ElencoCategorie } from './views/categorie.js';
import * as f from './format.js';

// Errori visibili sullo schermo: utili quando l'app è installata sulla Home e non c'è la console.
const riquadroErrori = document.getElementById('errori');
function mostraErrore(testo) {
    riquadroErrori.style.display = 'block';
    riquadroErrori.textContent = `${testo}\n\n${riquadroErrori.textContent}`.slice(0, 3000);
    setTimeout(() => { riquadroErrori.style.display = 'none'; }, 12000);
}
window.addEventListener('error', e => mostraErrore(e.message));
window.addEventListener('unhandledrejection', e => mostraErrore(e.reason?.message ?? String(e.reason)));

const RADICI = {
    collezione: collezione.Collezione,
    statistiche: Statistiche,
    cerca: Cerca,
    impostazioni: impostazioni.Impostazioni
};

/// Pagine apribili nella pila di una scheda (nome → componente con prop "id").
const PAGINE = {
    modellino: collezione.ModellinoPagina,
    vetrina: Vetrina,
    backup: impostazioni.BackupPagina,
    persone: impostazioni.Persone
};

const ETICHETTE = {
    collezione: { nome: 'Collezione', icona: 'auto' },
    statistiche: { nome: 'Statistiche', icona: 'grafico' },
    cerca: { nome: 'Cerca', icona: 'ricerca' },
    impostazioni: { nome: 'Impostazioni', icona: 'ingranaggio' }
};

const PaginaMancante = {
    template: `<Pagina titolo="Pagina non trovata"><Vuoto icona="avviso" titolo="Pagina non trovata" testo="Torna indietro e riprova."/></Pagina>`
};

const PaginaDellaPila = {
    props: { pagina: Object },
    template: `<component :is="componente" v-bind="pagina" />`,
    computed: { componente() { return PAGINE[this.pagina.nome] ?? PaginaMancante; } }
};

const App = {
    components: { Accesso, NonAutorizzato, PaginaDellaPila, ElencoCategorie },
    template: `
      <div v-if="!stato.pronto" class="caricamento" role="status" aria-label="Caricamento"><img src="icone/icona-180.png" alt=""><span>Modellini</span></div>
      <Accesso v-else-if="!stato.utente"/>
      <NonAutorizzato v-else-if="!stato.membro"/>
      <div v-else class="app" :class="{ largo: nav.largo, pieno: nav.largo }">
        <div v-if="!inLinea || stato.copiaDel" class="striscia-prova striscia-offline" role="status">
          Sei offline · dati {{ stato.copiaDel ? 'del ' + f.dataOra(stato.copiaDel) : 'dell’ultimo caricamento' }}, in sola lettura
        </div>
        <div v-if="stato.modo === 'prova'" class="striscia-prova">Modalità prova · dati inventati, solo su questo dispositivo</div>
        <div v-else-if="stato.modo === 'backup'" class="striscia-prova striscia-backup">
          Backup del {{ dataBackup }} · sola lettura <button type="button" onclick="location.reload()">Chiudi</button>
        </div>
        <div class="colonne">
          <!-- Schermo largo: barra laterale come nelle app Apple per Mac e iPad -->
          <aside v-if="nav.largo" class="barra-laterale">
            <div class="marchio"><img src="icone/icona-180.png" alt=""><span>Modellini</span></div>
            <nav class="laterale-voci">
              <button v-for="s in schede" :key="s" class="laterale-voce" :class="{ attiva: nav.scheda === s }"
                      :title="etichette[s].nome" @click="cambiaScheda(s)">
                <Icona :nome="etichette[s].icona" :dimensione="20"/>
                <span class="laterale-nome">{{ etichette[s].nome }}</span>
              </button>
            </nav>
            <!-- Categorie (A1 = 911 GT3…): un tocco filtra la collezione -->
            <div class="laterale-categorie">
              <div class="laterale-titolo">Categorie</div>
              <ElencoCategorie @scelta="mostraCollezione"/>
            </div>
            <button type="button" class="laterale-utente" :class="{ attiva: nav.scheda === 'impostazioni' }" title="Impostazioni" @click="cambiaScheda('impostazioni')">
              <span class="avatar" style="width:32px;height:32px;font-size:13px">{{ (stato.membro.nome || stato.membro.email).slice(0, 1).toUpperCase() }}</span>
              <span class="laterale-nome">
                <span>{{ stato.membro.nome || stato.membro.email }}</span>
                <small>{{ puoModificare() ? 'Può modificare' : 'Sola lettura' }}</small>
              </span>
            </button>
          </aside>
          <div class="colonna-elenco">
            <component :is="radice" :key="nav.scheda"/>
            <div v-if="cima" class="sovrapposta" :key="chiaveCima">
              <PaginaDellaPila :pagina="cima"/>
            </div>
          </div>
        </div>
        <nav v-if="!nav.largo" class="schede">
          <button v-for="s in SCHEDE" :key="s" class="scheda" :class="{ attiva: nav.scheda === s }" @click="cambiaScheda(s)">
            <Icona :nome="etichette[s].icona" :dimensione="24"/>
            <span>{{ etichette[s].nome }}</span>
          </button>
        </nav>
      </div>`,
    setup() {
        const cima = computed(() => pila().at(-1));
        // Connessione: senza rete si vede una striscia, come "Nessuna connessione" nelle app Apple.
        const inLinea = ref(navigator.onLine);
        addEventListener('online', () => { inLinea.value = true; if (stato.modo === 'supabase') caricaTutto().catch(() => {}); });
        addEventListener('offline', () => { inLinea.value = false; });
        return {
            stato, nav, cima, inLinea, cambiaScheda, puoModificare, f, SCHEDE, etichette: ETICHETTE,
            // Scelta una categoria si torna all'elenco della collezione (la vetrina, se aperta, resta e si filtra).
            mostraCollezione() {
                if (nav.scheda !== 'collezione') cambiaScheda('collezione');
                if (nav.pile.collezione.at(-1)?.nome !== 'vetrina') nav.pile.collezione = [];
            },
            // Sulla barra laterale le Impostazioni stanno in fondo, sulla riga dell'utente.
            schede: SCHEDE.filter(s => s !== 'impostazioni'),
            radice: computed(() => RADICI[nav.scheda]),
            chiaveCima: computed(() => `${nav.scheda}-${pila().length}-${cima.value?.nome}-${cima.value?.id ?? ''}`),
            dataBackup: computed(() => stato.backup?.creato.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }) ?? '')
        };
    }
};

const app = createApp(App);
for (const [nome, componente] of Object.entries({ ...componenti, ModellinoFoglio: collezione.ModellinoFoglio })) app.component(nome, componente);
app.config.errorHandler = (errore) => { console.error(errore); mostraErrore(errore?.message ?? String(errore)); };
app.mount('#app');

avvia().then(async () => {
    // In modalità prova si parte con qualche modellino inventato, così l'app si può provare subito.
    if (stato.modo === 'prova' && !db.modellini.length) {
        const { inizializzaProva } = await import('./prova.js');
        await inizializzaProva();
    }
});

if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
}
