# Trasforma il file Excel della collezione in un file di importazione per l'app (ZIP con dati.json e le foto).
# Uso (dal Terminale, nella cartella Modellini):
#     python3 strumenti/prepara-importazione.py "percorso/del/file.xlsx" importazione/importazione.zip
# Il risultato contiene dati veri: va nella cartella importazione/, che non viene pubblicata (vedi .gitignore).
# Poi si carica con strumenti/importa.html (vedi le istruzioni in cima a quel file).
#
# Come è letto l'Excel:
#   foglio "lista", righe fino alla prima riga vuota dopo l'elenco: un modellino per riga
#     A scaffale · B casa (D = Dolonne, M = Milano) · C numero · D gruppo (cod) · E marca · F modello · G tipo
#     H versione · I collegamento alla riga del foglio "foto" · J s/r (stradale/corsa) · K colore · L anno · M scala
#     N produttore · O codice · P Xmas (edizione di Natale) · Q, R, S note · T tiratura
#   sezioni sotto l'elenco: "MODIFICATE" (modellini modificati), legenda dei gruppi (A1 = 911 GT3 / touring…),
#     "ordinate", "pre order" e "da prendere" → desideri
#   foglio "foto": foto di ogni riga (immagini sopra il foglio o dentro le celle) e storia in colonna F
#   foglio "scatole": numeri dei modellini di cui si conserva la scatola originale
#   foglio "interessanti": desideri (titolo, codice, link)
import sys, re, json, html, zipfile, uuid, collections, datetime, posixpath

if len(sys.argv) != 3:
    sys.exit('Uso: python3 strumenti/prepara-importazione.py file.xlsx importazione/importazione.zip')
ORIGINE, DESTINAZIONE = sys.argv[1], sys.argv[2]

# Identificativi sempre uguali a ogni esecuzione: reimportare aggiorna gli stessi modellini invece di duplicarli.
SPAZIO = uuid.UUID('6d0f2b1e-6a43-4f6c-9a53-2f0c1e8a7b10')
def ident(testo): return str(uuid.uuid5(SPAZIO, testo))

x = zipfile.ZipFile(ORIGINE)
def leggi(nome): return x.read(nome).decode("utf-8")

# ---- Testi condivisi, fogli e relazioni -------------------------------------
condivisi = [html.unescape(''.join(re.findall(r'<t[^>]*>(.*?)</t>', si, re.S)))
             for si in re.findall(r'<si>(.*?)</si>', leggi('xl/sharedStrings.xml'), re.S)]

def relazioni(percorso):
    """Id → destinazione (percorso completo nello ZIP o indirizzo web)."""
    cartella = posixpath.dirname(posixpath.dirname(percorso))
    rel = posixpath.join(posixpath.dirname(percorso), '_rels', posixpath.basename(percorso) + '.rels')
    if rel not in x.namelist():
        return {}
    esito = {}
    for attr in re.findall(r'<Relationship ([^>]*)/>', leggi(rel)):
        i = re.search(r'Id="([^"]+)"', attr).group(1)
        t = html.unescape(re.search(r'Target="([^"]+)"', attr).group(1))
        esito[i] = t if 'TargetMode="External"' in attr or t.startswith('http') else posixpath.normpath(posixpath.join(posixpath.dirname(percorso), t))
    return esito

libro = leggi('xl/workbook.xml')
rel_libro = relazioni('xl/workbook.xml')
FOGLI = {nome: rel_libro[rid] for nome, rid in re.findall(r'<sheet name="([^"]+)"[^>]*r:id="(rId\d+)"', libro)}

def celle(foglio):
    """{riga: {colonna: valore}} più i collegamenti ipertestuali {(riga, colonna): url} e le immagini in cella {(riga, colonna): indice}."""
    percorso = FOGLI[foglio]
    testo = leggi(percorso)
    righe, in_cella = {}, {}
    for numero, contenuto in re.findall(r'<row r="(\d+)"[^>]*>(.*?)</row>', testo, re.S):
        riga = {}
        for attr, corpo in re.findall(r'<c ([^>]*?)(?:/>|>(.*?)</c>)', contenuto, re.S):
            col = re.search(r'r="([A-Z]+)\d+"', attr).group(1)
            vm = re.search(r'vm="(\d+)"', attr)
            if vm:
                in_cella[(int(numero), col)] = int(vm.group(1))
                continue
            v = re.search(r'<v>(.*?)</v>', corpo or '', re.S)
            if not v:
                t = re.search(r'<is>.*?<t[^>]*>(.*?)</t>', corpo or '', re.S)
                if t: riga[col] = html.unescape(t.group(1))
                continue
            v = v.group(1)
            riga[col] = condivisi[int(v)] if 't="s"' in attr else html.unescape(v)
        if riga:
            righe[int(numero)] = riga
    rel = relazioni(percorso)
    link = {}
    for attr in re.findall(r'<hyperlink ([^>]*)/>', testo):
        ref, rid = re.search(r'ref="([A-Z]+)(\d+)', attr), re.search(r'r:id="(rId\d+)"', attr)
        if ref and rid and rel.get(rid.group(1), '').startswith('http'):
            link[(int(ref.group(2)), ref.group(1))] = rel[rid.group(1)]
    return righe, link, in_cella, rel

def immagini_sopra(foglio):
    """{riga: [percorsi delle immagini]} per le immagini appoggiate sopra il foglio, da sinistra a destra."""
    rel = relazioni(FOGLI[foglio])
    disegni = [t for t in rel.values() if '/drawings/' in t]
    # Altezza delle righe (in EMU, 12700 per punto) per sapere dove cade ogni immagine.
    testo = leggi(FOGLI[foglio])
    normale = float((re.search(r'defaultRowHeight="([\d.]+)"', testo) or [0, 15])[1]) * 12700
    altezze = {int(n) - 1: float(h) * 12700 for n, h in re.findall(r'<row r="(\d+)"[^>]*?ht="([\d.]+)"', testo)}
    ultima = max(altezze, default=0) + 50
    cime = [0.0]
    for i in range(ultima):
        cime.append(cime[-1] + altezze.get(i, normale))
    def cima(indice):   # posizione verticale dell'inizio della riga (indice da 0)
        return cime[indice] if indice < len(cime) else cime[-1] + (indice - len(cime) + 1) * normale
    def riga_di(posizione):   # numero di riga (da 1) che contiene la posizione
        for i in range(len(cime) - 1):
            if cime[i] <= posizione < cime[i + 1]: return i + 1
        return len(cime)
    per_riga = collections.defaultdict(list)
    for disegno in disegni:
        rel_d = relazioni(disegno)
        for ancora in re.findall(r'<xdr:(?:twoCellAnchor|oneCellAnchor)[^>]*>(.*?)</xdr:(?:twoCellAnchor|oneCellAnchor)>', leggi(disegno), re.S):
            da = re.search(r'<xdr:from><xdr:col>(\d+)</xdr:col>.*?<xdr:row>(\d+)</xdr:row><xdr:rowOff>(-?\d+)</xdr:rowOff>', ancora, re.S)
            a = re.search(r'<xdr:to>.*?<xdr:row>(\d+)</xdr:row><xdr:rowOff>(-?\d+)</xdr:rowOff>', ancora, re.S)
            alto = re.search(r'<xdr:ext cx="\d+" cy="(\d+)"', ancora)
            immagine = re.search(r'r:embed="(rId\d+)"', ancora)
            if not (da and immagine and immagine.group(1) in rel_d):
                continue
            # L'immagine va alla riga in cui cade il suo centro: alcune partono in fondo alla riga sopra.
            inizio = cima(int(da.group(2))) + int(da.group(3))
            fine = cima(int(a.group(1))) + int(a.group(2)) if a else inizio + (int(alto.group(1)) if alto else 0)
            per_riga[riga_di((inizio + fine) / 2)].append((int(da.group(1)), rel_d[immagine.group(1)]))
    return {r: [p for _, p in sorted(v)] for r, v in per_riga.items()}

def immagini_in_cella():
    """Indice vm (da 1) → percorso dell'immagine, per le foto inserite dentro le celle."""
    if 'xl/richData/rdrichvalue.xml' not in x.namelist():
        return {}
    valori = [re.findall(r'<v[^>]*>(.*?)</v>', rv, re.S) for rv in re.findall(r'<rv [^>]*>(.*?)</rv>', leggi('xl/richData/rdrichvalue.xml'), re.S)]
    ordine = re.findall(r'<rel r:id="(rId\d+)"', leggi('xl/richData/richValueRel.xml'))
    rel = relazioni('xl/richData/richValueRel.xml')
    # metadata.xml: vm n → blocco n → valore ricco (di solito nello stesso ordine)
    meta = leggi('xl/metadata.xml')
    blocchi = re.findall(r'<rc t="\d+" v="(\d+)"/>', meta.split('<valueMetadata')[1]) if '<valueMetadata' in meta else []
    futuri = [int(i) for i in re.findall(r'<xlrd:rvb i="(\d+)"/>', meta)]
    esito = {}
    for vm in range(1, len(blocchi) + 1):
        indice_rv = futuri[int(blocchi[vm - 1])] if int(blocchi[vm - 1]) < len(futuri) else vm - 1
        if indice_rv < len(valori) and valori[indice_rv]:
            esito[vm] = rel.get(ordine[int(valori[indice_rv][0])])
    return esito

# ---- Pulizia dei valori -------------------------------------------------------
def pulito(v):
    return re.sub(r'\s+', ' ', str(v or '')).strip()

def numero_excel(v):
    """"1000" → "1000", "2014.0" → "2014" (i numeri arrivano come testo dall'XML)."""
    v = pulito(v)
    return v[:-2] if re.fullmatch(r'\d+\.0', v) else v

def anno(v):
    v = numero_excel(v)
    return int(v) if re.fullmatch(r'\d{4}', v) and 1880 <= int(v) <= 2100 else None

GENERI = {'s': 'stradale', 'r': 'corsa'}
CASE = {'D': 'Dolonne', 'M': 'Milano'}

lista, link_lista, _, _ = celle('lista')
foto_righe, _, foto_in_cella, _ = celle('foto')
scatole, _, _, _ = celle('scatole')
interessanti, link_interessanti, _, _ = celle('interessanti')
sopra = immagini_sopra('foto')
dentro = immagini_in_cella()

# Produttori scritti in modi diversi ("minichamps" e "Minichamps"): si sceglie la forma con l'iniziale maiuscola più usata.
forme = collections.defaultdict(collections.Counter)
for r in lista.values():
    if pulito(r.get('N')): forme[pulito(r['N']).lower()][pulito(r['N'])] += 1
def produttore(v):
    v = pulito(v)
    if not v: return ''
    varianti = forme[v.lower()]
    maiuscole = [f for f, _ in varianti.most_common() if f[0].isupper()]
    return maiuscole[0] if maiuscole else v[0].upper() + v[1:]

con_scatola = {pulito(p) for r in scatole.values() for p in str(r.get('A', '')).split('/') if pulito(p)}

def foto_di(riga_foto):
    if not riga_foto: return []
    percorsi = list(sopra.get(riga_foto, []))
    for (r, col), vm in sorted(foto_in_cella.items()):
        if r == riga_foto and dentro.get(vm): percorsi.append(dentro[vm])
    return [p for i, p in enumerate(percorsi) if p and p not in percorsi[:i]]

def modellino(r, chiave, **extra):
    riferimento = re.match(r'foto!A(\d+)', pulito(r.get('I')))
    riga_foto = int(riferimento.group(1)) if riferimento else None
    numero = numero_excel(r.get('C'))
    note = '\n'.join(n for n in (pulito(r.get(c)) for c in 'QRS') if n)
    scaffale = numero_excel(r.get('A'))
    m = {
        'id': ident('modellino:' + chiave),
        'numero': numero,
        'casa': CASE.get(pulito(r.get('B')).upper(), ''),
        'scaffale': scaffale if scaffale.isdigit() else scaffale.lower(),
        'cod': pulito(r.get('D')).upper(),
        'marca': pulito(r.get('E')), 'modello': numero_excel(r.get('F')), 'tipo': numero_excel(r.get('G')),
        'versione': numero_excel(r.get('H')),
        'genere': GENERI.get(pulito(r.get('J')).lower(), ''),
        'colore': pulito(r.get('K')), 'anno': anno(r.get('L')), 'scala': pulito(r.get('M')),
        'produttore': produttore(r.get('N')), 'codice': pulito(r.get('O')),
        'tiratura': numero_excel(r.get('T')),
        'natale': bool(pulito(r.get('P'))), 'scatola': numero in con_scatola, 'modificata': False,
        'note': note,
        'descrizione': str(foto_righe.get(riga_foto, {}).get('F', '')).strip() if riga_foto else '',
        'foto_file': foto_di(riga_foto),
    }
    m.update(extra)
    return m

# ---- Elenco principale ---------------------------------------------------------
modellini, fine_elenco = [], None
for n in sorted(lista):
    if n == 1: continue
    r = lista[n]
    if 'MODIFICATE' in [pulito(v).upper() for v in r.values()]:
        fine_elenco = n
        break
    if not (pulito(r.get('E')) or pulito(r.get('F')) or pulito(r.get('H'))):
        continue                                    # riga vuota o con il solo numero (posto libero)
    modellini.append(modellino(r, numero_excel(r.get('C')) or f'riga{n}'))
per_numero = {m['numero']: m for m in modellini if m['numero']}

# ---- Sezioni sotto l'elenco ------------------------------------------------------
TITOLI = {'MODIFICATE': 'modificate', 'ORDINATE': 'ordinate', 'PRE ORDER': 'pre order', 'DA PRENDERE': 'da prendere',
          'RUBATE': 'rubate', 'DOLONNE': 'altro'}
sezione, gruppi, desideri, avvisi = None, {}, [], []
for n in sorted(r for r in lista if fine_elenco and r >= fine_elenco):
    r = lista[n]
    valori = [pulito(v) for v in r.values() if pulito(v)]
    if len(valori) == 1 and valori[0].upper() in TITOLI:
        sezione = TITOLI[valori[0].upper()]
        continue
    # Legenda dei gruppi: coppie codice / descrizione nelle colonne D-E, G-H, J-K, M-N.
    coppie = [(pulito(r.get(a)), pulito(r.get(b))) for a, b in ('DE', 'GH', 'JK', 'MN')]
    if any(re.fullmatch(r'[A-Z]\d?', c) and d for c, d in coppie) and not r.get('C') and not r.get('O'):
        for c, d in coppie:
            if re.fullmatch(r'[A-Z]\d?', c) and d: gruppi[c] = d
        sezione = 'legenda'
        continue
    if sezione == 'modificate':
        numero = numero_excel(r.get('C'))
        if numero in per_numero:
            m = per_numero[numero]
            m['modificata'] = True
            nota = '\n'.join(n_ for n_ in (pulito(r.get(c)) for c in 'QRS') if n_)
            if nota and nota not in m['note']: m['note'] = '\n'.join(filter(None, [m['note'], nota]))
        elif pulito(r.get('E')) or pulito(r.get('H')):
            modellini.append(modellino(r, f'modificata:{pulito(r.get("E"))}:{pulito(r.get("H"))}', modificata=True))
        continue
    if sezione in ('ordinate', 'pre order', 'da prendere'):
        if not (pulito(r.get('E')) or pulito(r.get('H'))):
            continue
        parti = [pulito(r.get(c)) for c in 'EFGH']
        titolo = ' '.join(p for p in parti if p)
        url = next((v for v in (pulito(r.get(c)) for c in r) if v.startswith('http')), '') or next((u for (rr, _), u in link_lista.items() if rr == n), '')
        dettagli = [pulito(r.get(c)) for c in 'KMNQRT' if pulito(r.get(c))]
        stato_testo = {'ordinate': 'Ordinato', 'pre order': 'Pre-ordine', 'da prendere': ''}[sezione]
        desideri.append({'id': ident(f'desiderio:lista:{n}'), 'titolo': titolo, 'codice': pulito(r.get('O')) if not pulito(r.get('O')).startswith('http') else '',
                         'link': url, 'note': ' · '.join(filter(None, [stato_testo, *dettagli])), 'stato': 'da prendere'})
        continue
    if valori:
        avvisi.append(f'riga {n} della lista non importata (sezione "{sezione or "?"}"): {" | ".join(valori)[:120]}')

# ---- Foglio "interessanti" -------------------------------------------------------
for n in sorted(interessanti):
    r = interessanti[n]
    valori = [(c, pulito(v)) for c, v in sorted(r.items(), key=lambda cv: (len(cv[0]), cv[0])) if pulito(v)]
    if not valori: continue
    titolo = valori[0][1]
    url = next((v for _, v in valori if v.startswith('http')), '') or next((u for (rr, _), u in link_interessanti.items() if rr == n), '')
    codici = [v for c, v in valori[1:] if not v.startswith('http')]
    desideri.append({'id': ident(f'desiderio:interessanti:{n}'), 'titolo': titolo, 'codice': codici[0] if codici else '',
                     'link': url, 'note': ' · '.join(codici[1:]), 'stato': 'interessante'})

# ---- Archivio di importazione ------------------------------------------------------
usate = sorted({p for m in modellini for p in m['foto_file']})
mancanti = [p for p in usate if p not in x.namelist()]
for m in modellini:
    m['foto_file'] = [p for p in m['foto_file'] if p not in mancanti]
dati = {'app': 'Modellini-importazione', 'versione': 1, 'creato': datetime.datetime.now().isoformat(timespec='seconds'),
        'origine': posixpath.basename(ORIGINE), 'modellini': modellini, 'desideri': desideri, 'gruppi': gruppi}
with zipfile.ZipFile(DESTINAZIONE, 'w', zipfile.ZIP_STORED) as uscita:
    uscita.writestr('dati.json', json.dumps(dati, ensure_ascii=False, indent=1))
    for p in usate:
        if p not in mancanti: uscita.writestr(p, x.read(p))

print(f'Modellini: {len(modellini)} (con foto {sum(1 for m in modellini if m["foto_file"])}, foto {sum(len(m["foto_file"]) for m in modellini)}, '
      f'con storia {sum(1 for m in modellini if m["descrizione"])}, con scatola {sum(1 for m in modellini if m["scatola"])}, '
      f'modificati {sum(1 for m in modellini if m["modificata"])})')
print(f'Desideri: {len(desideri)} · Gruppi nella legenda: {len(gruppi)}')
print(f'Senza foto: {", ".join(m["numero"] or m["versione"] for m in modellini if not m["foto_file"]) or "nessuno"}')
for a in avvisi: print('Attenzione:', a)
for p in mancanti: print('Attenzione: immagine mancante', p)
print('Creato', DESTINAZIONE)
