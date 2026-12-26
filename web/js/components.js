// Componenti dell'interfaccia in stile iOS (liste raggruppate, pannelli dal basso, campi, foto).
import { svg } from './icone.js';
import { leggiNumero, numeroCampo } from './format.js';
import { indietro } from './nav.js';
import { puoModificare, urlFoto, miniatura } from './store.js';

export const Icona = {
    props: { nome: String, dimensione: { type: Number, default: 22 } },
    template: `<span class="icona" v-html="html"></span>`,
    computed: { html() { return svg(this.nome, this.dimensione); } }
};

export const IconaQuadrata = {
    components: { Icona },
    props: { nome: String, colore: String, dimensione: { type: Number, default: 30 } },
    template: `<span class="icona-quadrata" :style="stile"><Icona :nome="nome" :dimensione="Math.round(dimensione * 0.6)"/></span>`,
    computed: {
        stile() {
            return { width: `${this.dimensione}px`, height: `${this.dimensione}px`, background: this.colore ?? 'var(--accento)',
                     borderRadius: `${this.dimensione * 0.24}px` };
        }
    }
};

/// Pagina con barra di navigazione (titolo grande nelle pagine principali, piccolo nei dettagli).
export const Pagina = {
    components: { Icona },
    props: { titolo: String, grande: Boolean, conIndietro: { type: Boolean, default: true }, sottotitolo: String },
    template: `
      <div class="pagina">
        <header class="barra" :class="{ grande, scorsa }">
          <div class="barra-riga">
            <button v-if="conIndietro && !grande" class="pulsante-barra indietro" @click="indietro" aria-label="Indietro">
              <Icona nome="indietro"/>
            </button>
            <div class="barra-titolo" :class="{ nascosto: grande && !scorsa }">{{ titolo }}</div>
            <div class="barra-azioni"><slot name="azioni"/></div>
          </div>
        </header>
        <main class="contenuto" @scroll.passive="e => scorsa = e.target.scrollTop > (grande ? 30 : 56)">
          <div v-if="grande" class="testa-grande">
            <h1 class="titolo-grande">{{ titolo }}</h1>
            <p v-if="sottotitolo" class="sottotitolo-grande">{{ sottotitolo }}</p>
          </div>
          <slot/>
        </main>
      </div>`,
    data() { return { scorsa: false }; },
    methods: { indietro }
};

export const Gruppo = {
    // Le note spiegano come modificare: si vedono solo a chi può modificare, salvo "nota-sempre".
    props: { titolo: String, nota: String, notaSempre: Boolean },
    template: `
      <section class="gruppo">
        <h2 v-if="titolo || $slots.intestazione" class="gruppo-titolo"><slot name="intestazione">{{ titolo }}</slot></h2>
        <div class="gruppo-celle"><slot/></div>
        <p v-if="(nota || $slots.nota) && (notaSempre || puoModificare())" class="gruppo-nota"><slot name="nota">{{ nota }}</slot></p>
      </section>`,
    methods: { puoModificare }
};

/// Riga di una lista. Con @click diventa toccabile (con freccia se `freccia`).
export const Riga = {
    components: { Icona, IconaQuadrata },
    props: {
        titolo: [String, Number], sottotitolo: String, valore: [String, Number],
        icona: String, colore: String, quadrata: Boolean, freccia: Boolean,
        selezionata: Boolean, distruttiva: Boolean, azione: Boolean, disabilitata: Boolean
    },
    // Il gestore @click passato dal genitore arriva direttamente sul pulsante (attributo ereditato).
    template: `
      <component :is="toccabile ? 'button' : 'div'" class="riga" :type="toccabile ? 'button' : null"
                 :class="{ toccabile, selezionata, distruttiva, azione }" :disabled="disabilitata">
        <slot name="inizio"/>
        <span v-if="icona" class="riga-icona">
          <IconaQuadrata v-if="quadrata" :nome="icona" :colore="colore"/>
          <Icona v-else :nome="icona" :style="colore ? { color: colore } : null"/>
        </span>
        <span class="riga-testi">
          <span class="riga-titolo"><slot name="titolo">{{ titolo }}</slot></span>
          <span v-if="sottotitolo || $slots.sottotitolo" class="riga-sottotitolo"><slot name="sottotitolo">{{ sottotitolo }}</slot></span>
          <slot/>
        </span>
        <span v-if="valore !== undefined && valore !== null && valore !== ''" class="riga-valore">{{ valore }}</span>
        <slot name="fine"/>
        <span v-if="freccia" class="riga-freccia"><Icona nome="avanti" :dimensione="16"/></span>
      </component>`,
    computed: { toccabile() { return !!this.$attrs.onClick; } }
};

/// Segnaposto animato mentre i dati arrivano (come i riquadri grigi delle app Apple).
export const Segnaposto = {
    props: { altezza: { type: Number, default: 0 }, righe: { type: Number, default: 0 } },
    template: `
      <div class="segnaposto" role="status" aria-label="Caricamento">
        <div v-if="altezza" class="segnaposto-blocco" :style="{ height: altezza + 'px' }"></div>
        <div v-for="i in righe" :key="i" class="segnaposto-riga"><i></i><span><b :style="{ width: (70 - i * 9) + '%' }"></b><b></b></span></div>
      </div>`
};

/// Schermata vuota: icona grande in un cerchio colorato, titolo, spiegazione e (per chi può modificare) il pulsante per cominciare.
export const Vuoto = {
    components: { Icona },
    props: { icona: String, titolo: String, testo: String, azione: String, compatto: Boolean },
    emits: ['azione'],
    template: `
      <div class="vuoto" :class="{ compatto }">
        <span class="vuoto-icona"><Icona :nome="icona || 'lista'" :dimensione="compatto ? 28 : 36"/></span>
        <div class="vuoto-titolo">{{ titolo }}</div>
        <div class="vuoto-testo" v-if="testo">{{ testo }}</div>
        <button v-if="azione && puoModificare()" type="button" class="vuoto-azione" @click="$emit('azione')">{{ azione }}</button>
        <slot/>
      </div>`,
    methods: { puoModificare }
};

/// Pannello modale con Annulla / Fine, come i fogli di iOS.
export const Foglio = {
    props: { titolo: String, conferma: { type: String, default: 'Fine' }, confermaDisabilitata: Boolean, soloChiudi: Boolean, largo: Boolean },
    // "conferma" non è dichiarato in emits: così il gestore resta in $attrs e se ne può attendere la Promise.
    emits: ['annulla'],
    template: `
      <Teleport to="body">
        <!-- Si chiude toccando fuori solo se il tocco è iniziato fuori (selezionando testo e rilasciando fuori non si chiude) -->
        <div ref="sfondo" class="foglio-sfondo" @pointerdown.self="premutoFuori = true" @click.self="premutoFuori && $emit('annulla'); premutoFuori = false">
          <div class="foglio" :class="{ largo, trascinato: spostamento > 0 }" role="dialog" :aria-label="titolo"
               :style="spostamento ? { transform: 'translateY(' + spostamento + 'px)' } : null">
            <!-- Barretta e intestazione si trascinano verso il basso per chiudere, come i fogli di iOS -->
            <div class="foglio-maniglia" @pointerdown="inizia" aria-hidden="true"><i></i></div>
            <header class="foglio-barra" @pointerdown="e => !e.target.closest('button') && inizia(e)">
              <button class="pulsante-testo" @click="$emit('annulla')">{{ soloChiudi ? 'Chiudi' : 'Annulla' }}</button>
              <div class="foglio-titolo">{{ titolo }}</div>
              <button v-if="!soloChiudi" class="pulsante-testo forte" :disabled="confermaDisabilitata || inCorso"
                      @click="confermaFoglio">{{ inCorso ? '…' : conferma }}</button>
              <span v-else class="pulsante-testo segnaposto"></span>
            </header>
            <div class="foglio-contenuto"><slot/></div>
          </div>
        </div>
      </Teleport>`,
    data() { return { inCorso: false, spostamento: 0, premutoFuori: false }; },
    methods: {
        inizia(e) {
            if (e.button > 0) return;
            const y0 = e.clientY, t0 = performance.now();
            const muovi = ev => { this.spostamento = Math.max(0, ev.clientY - y0); };
            const fine = ev => {
                removeEventListener('pointermove', muovi); removeEventListener('pointerup', fine); removeEventListener('pointercancel', fine);
                const dy = Math.max(0, ev.clientY - y0), velocita = dy / Math.max(1, performance.now() - t0);
                // Chiude se trascinato abbastanza in basso o con un gesto veloce.
                if (dy > 140 || (dy > 40 && velocita > 0.6)) this.$emit('annulla');
                else this.spostamento = 0;
            };
            addEventListener('pointermove', muovi); addEventListener('pointerup', fine); addEventListener('pointercancel', fine);
        },
        /// Esc chiude solo il foglio in primo piano.
        tasto(e) { if (e.key === 'Escape' && [...document.querySelectorAll('.foglio-sfondo')].at(-1) === this.$refs.sfondo) this.$emit('annulla'); },
        // Nome diverso dal prop "conferma" (testo del pulsante): con lo stesso nome Vue usa il prop e il clic non fa nulla.
        async confermaFoglio() {
            this.inCorso = true;
            try { await this.$attrs.onConferma?.(); }
            catch (errore) { alert('Salvataggio non riuscito: ' + (errore?.message ?? errore)); }
            finally { this.inCorso = false; }
        }
    },
    inheritAttrs: false,
    mounted() { document.body.classList.add('con-foglio'); addEventListener('keydown', this.tasto); },
    unmounted() { removeEventListener('keydown', this.tasto); if (!document.querySelector('.foglio')) document.body.classList.remove('con-foglio'); }
};

// ---- Campi ----------------------------------------------------------------

/// Campo di testo. "suggerimenti": valori già usati, proposti mentre si scrive (marche, produttori…).
// Confronto senza maiuscole e accenti, per i suggerimenti.
const semplice = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/// Campo di testo. Con "suggerimenti" (valori già usati, dal più frequente) mostra sotto il campo
/// i valori che corrispondono a ciò che si scrive, da toccare (Safari su iPad mostra male le datalist).
export const CampoTesto = {
    props: { etichetta: String, modelValue: String, segnaposto: String, multilinea: Boolean, tipo: { type: String, default: 'text' }, suggerimenti: Array },
    emits: ['update:modelValue'],
    template: `
      <label class="campo" :class="{ multilinea, 'con-suggerimenti': aperto && scelte.length }">
        <span v-if="etichetta" class="campo-etichetta">{{ etichetta }}</span>
        <textarea v-if="multilinea" :value="modelValue" :placeholder="segnaposto" rows="3"
                  @input="$emit('update:modelValue', $event.target.value)"></textarea>
        <input v-else :type="tipo" :value="modelValue" :placeholder="segnaposto ?? etichetta" autocomplete="off"
               autocapitalize="sentences" @input="$emit('update:modelValue', $event.target.value)"
               @focus="aperto = true" @blur="aperto = false">
        <span v-if="aperto && scelte.length" class="suggerimenti" role="listbox" :aria-label="'Suggerimenti per ' + etichetta">
          <button v-for="s in scelte" :key="s" type="button" class="suggerimento" role="option"
                  @pointerdown.prevent @mousedown.prevent @click="scegli(s)">{{ s }}</button>
        </span>
      </label>`,
    data() { return { aperto: false }; },
    computed: {
        // Prima i valori che iniziano con ciò che si scrive, poi quelli che lo contengono; al massimo 8.
        scelte() {
            if (!this.suggerimenti?.length) return [];
            const scritto = semplice(this.modelValue);
            if (!scritto) return this.suggerimenti.slice(0, 8);
            const altri = this.suggerimenti.filter(s => semplice(s) !== scritto);
            const inizio = altri.filter(s => semplice(s).startsWith(scritto));
            const dentro = altri.filter(s => !semplice(s).startsWith(scritto) && semplice(s).includes(scritto));
            return [...inizio, ...dentro].slice(0, 8);
        }
    },
    methods: {
        scegli(valore) { this.$emit('update:modelValue', valore); this.aperto = false; document.activeElement?.blur(); }
    }
};

export const CampoNumero = {
    props: { etichetta: String, modelValue: Number, unita: String, segnaposto: String },
    emits: ['update:modelValue'],
    template: `
      <label class="campo">
        <span class="campo-etichetta">{{ etichetta }}</span>
        <input class="numero" :value="testo" inputmode="numeric" :placeholder="segnaposto ?? '–'"
               @input="aggiorna($event.target.value)" @keyup.enter="$event.target.blur()" @blur="testo = numeroCampo(modelValue)">
        <span v-if="unita" class="campo-unita">{{ unita }}</span>
      </label>`,
    data() { return { testo: numeroCampo(this.modelValue) }; },
    watch: { modelValue(v) { if (leggiNumero(this.testo) !== v) this.testo = numeroCampo(v); } },
    methods: {
        aggiorna(testo) { this.testo = testo; this.$emit('update:modelValue', leggiNumero(testo)); },
        numeroCampo
    }
};

export const CampoScelta = {
    props: { etichetta: String, modelValue: [String, Number, null], opzioni: Array },
    emits: ['update:modelValue'],
    template: `
      <label class="campo">
        <span class="campo-etichetta">{{ etichetta }}</span>
        <select :value="modelValue ?? ''" @change="$emit('update:modelValue', $event.target.value || '')">
          <option v-for="o in opzioni" :key="o.valore ?? ''" :value="o.valore ?? ''">{{ o.nome }}</option>
        </select>
      </label>`
};

export const Interruttore = {
    props: { etichetta: String, modelValue: Boolean, disabilitato: Boolean },
    emits: ['update:modelValue'],
    template: `
      <label class="campo interruttore">
        <span class="campo-etichetta pieno">{{ etichetta }}</span>
        <input type="checkbox" role="switch" :checked="modelValue" :disabled="disabilitato"
               @change="$emit('update:modelValue', $event.target.checked)">
      </label>`
};

// ---- Foto -----------------------------------------------------------------
/// Foto salvata (percorso "foto/…"). Si carica solo quando entra nello schermo; senza foto mostra la sagoma di un'auto.
/// piccola: usa la miniatura (per elenchi e anteprime).
export const Foto = {
    components: { Icona },
    props: { percorso: String, piccola: Boolean, alt: { type: String, default: '' } },
    template: `
      <span ref="cornice" class="foto" :class="{ piccola, vuota: !url }">
        <img v-if="url" :src="url" :alt="alt" draggable="false" @error="url = ''">
        <Icona v-else nome="auto" :dimensione="piccola ? 22 : 56"/>
      </span>`,
    data() { return { url: '' }; },
    watch: { percorso() { this.url = ''; this.osserva(); } },
    mounted() { this.osserva(); },
    unmounted() { this.osservatore?.disconnect(); },
    methods: {
        osserva() {
            this.osservatore?.disconnect();
            if (!this.percorso) return;
            if (!('IntersectionObserver' in window)) { this.carica(); return; }
            this.osservatore = new IntersectionObserver(voci => {
                if (voci.some(v => v.isIntersecting)) { this.osservatore.disconnect(); this.carica(); }
            }, { rootMargin: '300px' });
            this.osservatore.observe(this.$refs.cornice);
        },
        async carica() {
            const richiesto = this.percorso;
            const url = await urlFoto(this.piccola ? miniatura(richiesto) : richiesto);
            // Se nel frattempo la foto è cambiata, questa risposta non serve più.
            if (richiesto === this.percorso) this.url = url;
        }
    }
};

export const componenti = {
    Icona, IconaQuadrata, Pagina, Gruppo, Riga, Segnaposto, Vuoto, Foglio, CampoTesto, CampoNumero, CampoScelta, Interruttore, Foto
};
