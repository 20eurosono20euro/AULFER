# FERRARA STUDY MAP — Fonti e verifica dei dati geografici

**Data di consultazione di tutte le fonti: 2026-12-14** (ora locale Europe/Rome).

Ambito di questo documento: geocodifica delle 18 sedi della pagina «Le sale studio di Unife» e dei 5 punti di interesse richiesti, più le fonti aggiuntive (aperture straordinarie natalizie, Biblioteca Comunale Ariostea, altri spazi comunali, coerenza con le pagine delle biblioteche Unife).

Perimetro di lavoro: sono stati creati/modificati solo file dentro `research/geo/`. Nessuna fonte è stata inventata: dove un dato non è leggibile o non è pubblicato, è scritto esplicitamente «non verificabile» o «da verificare».

File prodotti in questa cartella: `GEO.json` (23 schede: 18 sedi Unife + 5 punti di interesse), `EXTRA_VENUES.json` (6 spazi comunali), `SOURCES.md` (questo documento).

---

## 0. Metodo

1. **Fonte primaria**: la pagina Unife delle sale studio (18 sedi: 7 biblioteche, 11 dipartimenti/poli/sedi esterne) con orari, capienze e riferimenti. Gli orari e le capienze sono stati estratti dal committente; qui si verificano **coordinate, indirizzi e fonti aggiuntive**.
2. **Geocodifica OSM**: Nominatim (`/search`, `format=jsonv2`, `countrycodes=it`, `Accept-Language: it`), User-Agent `FerraraStudyMap/1.0 (research)`, una richiesta ogni 1,4 s (rispetto della usage policy).
3. **Confronto con Google**: le coordinate «google» provengono dal committente (nessuna chiamata alle API Google, nessuna chiave disponibile).
4. **Terza fonte indipendente**: il blocco **JSON-LD schema.org** (`@type: Library`) presente nelle pagine delle biblioteche Unife, che contiene `geo.latitude`/`geo.longitude` ufficiali, oltre ad address/telefono/email.
5. **Distanze**: formula haversine (raggio 6.371.000 m). Soglie: **alta** = due fonti entro ~40 m; **media** = entro ~150 m oppure una sola fonte disponibile; **bassa** = divergenza oltre ~150 m o coordinate disponibili solo a livello di via.

---

## 1. Fonte primaria — pagina «Le sale studio di Unife»

- URL canonico: https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio (HTTP 200)
- Contenuto: elenco delle sale studio con indirizzo, capienza, posti con prese elettriche, posti PC, presenza di sale prenotabili; due tabelle («Biblioteche» e «Dipartimenti»), una sezione «Aule studio esterne» e una sezione «Aperture straordinarie».
- Limite noto: la pagina **non pubblica coordinate**, solo indirizzi civici. Tutte le coordinate di questo lavoro sono quindi derivate (Nominatim / JSON-LD Unife / Google).

### 1.1 Divergenze già visibili nella fonte primaria

- **Biblioteca Chimico-Biologica**: la pagina indica «Piazzetta Giuseppe Sgarbi, 2»; OSM mappa la biblioteca in **Via Fossato di Mortara 17** e il link Google della stessa pagina punta a **Via Fossato di Mortara 19**. Vedi §2.1.
- **CAP del quartiere Borgo Punta**: gli indirizzi OSM di Via Borsari, Via Mortara, Via Machiavelli riportano **44123**, mentre la lista del committente riporta 44121. Discrepanza registrata e **non corretta d'ufficio**: il CAP è un dato dell'anagrafe, non della mappa.

---

## 2. Geocodifica — risultati

File dati: `GEO.json` (23 record: 18 sedi + 5 POI), con i campi `nominatim`, `google`, `unife_jsonld`, `chosen`, `chosen_source`, `confidence`, i tre delta in metri e una `note` per ogni sede.

### 2.1 Sedi Unife (18)

| slug | indirizzo (fonte primaria) | coordinate scelte | fonte della scelta | confidenza | Δ Nominatim↔Google | Δ Nominatim↔JSON-LD |
|---|---|---|---|---|---|---|
| architettura | Via Quartieri 8 | 44.8283179, 11.6223367 | JSON-LD Unife | alta | 5,8 m | 5,8 m |
| chimico-biologica | Piazzetta Giuseppe Sgarbi 2 (OSM: Via Fossato di Mortara 17) | 44.8374468, 11.6314165 | JSON-LD Unife | alta | — | 9,9 m |
| economia | Via Voltapaletto 11 | 44.8356262, 11.6224743 | JSON-LD Unife | alta | 3,3 m | 25,3 m |
| giurisprudenza | Corso Ercole I d'Este 37 | 44.8448027, 11.6223946 | JSON-LD Unife | alta | 25,0 m | 4,3 m |
| lettere | Via Savonarola 27 | 44.8325989, 11.6276149 | JSON-LD Unife | alta | 5,3 m | 5,3 m |
| matematica | Via Machiavelli 30 | 44.8386137, 11.6298936 | JSON-LD Unife | alta | 40,2 m | 40,2 m |
| scientifico-tecnologica | Via Saragat 1 | 44.8338625, 11.5992251 | Google | **bassa** | 69,7 m | 173,7 m |
| dip.architettura | Via della Ghiara 36 | 44.8294320, 11.6217830 | Nominatim (nodo civico) | alta | 35,5 m | — |
| dip.economia | Via Voltapaletto 11 | 44.8354358, 11.6223043 | Nominatim (nodo dipartimento) | alta | 13,0 m | — |
| dip.giurisprudenza | Corso Ercole I d'Este 44 | 44.8446599, 11.6226357 | Nominatim (nodo civico) | media | — | — |
| dip.matematica | Via Machiavelli 30 | 44.8387597, 11.6303596 | Nominatim (centroide via) | media | — | — |
| dip.studi-umanistici | Via delle Scienze 41b | 44.8322855, 11.6201619 | Nominatim (nodo civico) | media | — | — |
| polo-chimico-biomedico | Via Borsari 46 | 44.8386517, 11.6336293 | Nominatim (nodo civico) | media | — | — |
| polo-adelardi | Via degli Adelardi 33 | 44.8357011, 11.6209243 | Nominatim (nodo civico) | media | — | — |
| polo-cona | Via Aldo Moro 22 (Cona) | 44.8005107, 11.7007250 | Nominatim (centroide via) | **bassa** | — | — |
| polo-scientifico-tecnologico | Via Saragat 1 | 44.8340884, 11.5984003 | Nominatim (nodo polo) | media | 69,7 m | — |
| santa-maria-consolazione | Via Mortara 94 | 44.8403149, 11.6329216 | Google | media | 363,5 m | — |
| darsena | Via Darsena 73 | 44.8364374, 11.6027098 | Nominatim (nodo civico) | media | — | — |

Bilancio sulle 23 schede totali: **9 alta, 12 media, 2 bassa** (`scientifico-tecnologica`, `polo-cona`).

### 2.2 Casi critici (da leggere prima di usare le coordinate)

**a) Scientifico-tecnologica — tre fonti divergenti di ~200 m.**
Stesso campus (Via Saragat 1), tre punti: JSON-LD Unife **44.8327500 / 11.5972640**; Google **44.8338625 / 11.5992251**; nodo OSM «Polo Scientifico e Tecnologico» **44.8340884 / 11.5984003**. Google e OSM distano fra loro 69,7 m e sono stati preferiti; il JSON-LD ufficiale resta un outlier a 173,7 m da OSM e 198 m da Google. Non è possibile stabilire da qui quale punto corrisponda all'edificio della sala studio: **da verificare sul campo**. In `GEO.json` la confidenza è «bassa» proprio per questo.

**b) Chimico-biologica — l'indirizzo è incoerente, le coordinate no.**
Tutte le fonti stanno entro ~35 m nello stesso complesso (ex convento di S. Maria delle Grazie): JSON-LD 44.8374468/11.6314165; nodo OSM del civico «Sgarbi 2» 44.8374227/11.6314099 (14 m); nodo OSM della biblioteca su Via Fossato di Mortara 17 44.8375073/11.6315079 (9,9 m); link Google della pagina Unife (Via Fossato di Mortara 19) 44.8372928/11.6312440 (25 m). Le coordinate sono affidabili, **l'indirizzo va riconciliato in app** (probabile doppio accesso: Piazzetta Sgarbi 2 e Via Fossato di Mortara).

**c) Santa Maria della Consolazione — Nominatim non risolve il civico 94.**
La query restituisce il **centroide di Via Mortara** (way 23868101, bbox 44.8336559–44.8409664 / 11.6291077–11.6330982), che dista 363,5 m dal punto Google. Poiché il punto Google cade dentro l'estensione della via, dove stanno i civici alti, è stato scelto Google; il centroide viene riportato come `nominatim` per trasparenza. **Da verificare sul campo.**

**d) Polo didattico di Cona — nessun civico geocodificato.**
«Via Aldo Moro 22, 44121 Ferrara» restituisce due civici 22 in **comuni sbagliati**: Poggio Renatico (44.7609310/11.4890586) e Terre del Reno/Mirabello (44.8194445/11.4491480). Solo la query con «Cona» dà il centroide della via (44.8005107/11.7007250), che è l'unico dato disponibile: precisione a livello stradale, confidenza «bassa».

**e) Matematica — solo centroide di via in OSM.**
Nominatim non ha il civico 30 di Via Machiavelli: dà il centroide della via (44.8387597/11.6303596), 40,2 m dal punto ufficiale Unife/Google della biblioteca (44.8386137/11.6298936). Per la mappa si usa il JSON-LD, che è a scala di edificio.

**f) Biblioteca di Economia vs Dipartimento di Economia.**
Sono lo stesso stabile di Via Voltapaletto 11: biblioteca 44.8356262/11.6224743 (JSON-LD), dipartimento 44.8354358/11.6223043 (nodo OSM), 23 m di distanza. Le due schede restano separate perché la fonte primaria le elenca separatamente.


---

## 3. Punti di interesse (5)

| slug | query Nominatim | coordinate | confidenza | note |
|---|---|---|---|---|
| biblioteca-ariostea | «Via delle Scienze 17, Ferrara» | 44.8326967, 11.6217020 | alta | nodo OSM `amenity/library` con nome «Biblioteca Comunale Ariostea», `operator` Comune di Ferrara, `wikidata` Q1117857; `extratags` con telefono, fax ed email ufficiali. `opening_hours`: Mo-Fr 09:00-19:00; Sa 09:00-13:00 — coerente con la pagina comunale. |
| duomo-ferrara | «Duomo, Ferrara» | 44.8356190, 11.6202432 | media | `place_of_worship`, importance 0,427 (alta confidenza del geocoder, una sola fonte indipendente). |
| castello-estense | «Castello Estense, Ferrara» | 44.8375096, 11.6198419 | media | importance 0,444. |
| stazione-ferrara | «Stazione di Ferrara» | 44.8428777, 11.6039031 | media | importance 0,407. |
| lidl-oroboni | «Lidl, Via Oroboni, Ferrara» | 44.8458288, 11.6069178 | media | il risultato OSM è «Lidl, 3, Via Antonio Fortunato Oroboni»: **civico 3 confermato da OSM**, mentre l'indirizzo fornito dal committente non riportava il civico. |

Distanze e note complete per ogni POI sono in `GEO.json`.

---

## 4. Fonti aggiuntive

### 4.1 Aperture straordinarie natalizie della Biblioteca Chimico-Biologica

**Cosa è confermato**

1. Esiste un avviso ufficiale Unife dedicato: https://biblioteche.unife.it/SebinaOpac/news/aperture-straordinarie-festivita-natalizie/1116 (HTTP 200, consultato 2026-12-14).
2. Nella pagina è incorporato un blocco JSON-LD con `@type: Event`, quindi i dati sono leggibili da macchina:

> { "name": "Aperture straordinarie - Festività natalizie", "description": "Apertura straordinaria delle sale studio della Biblioteca chimico-biologica S. Maria delle Grazie durante le festività natalizie", "startDate": "2026-12-24", "endDate": "2027-01-05" }

3. L'avviso riguarda esplicitamente le **sale studio** della biblioteca «S. Maria delle Grazie» (la sede di Piazzetta Sgarbi / Via Fossato di Mortara) e copre il periodo **24 dicembre 2026 – 5 gennaio 2027**.

**Cosa NON è leggibile**

- **Gli orari giorno per giorno sono pubblicati solo come immagine** (locandina). La pagina non contiene testo con le fasce orarie: il riferimento machine-readable si limita alle due date. Il file immagine è `orari_sale_studio(1)(1).png` (endpoint `fm/api.do?mode=readfile`), non interpretabile in questa sede (nessun OCR disponibile, nessun input immagine).
- Quindi: **date confermate, orari «da verificare».** In app conviene mostrare «24/12/2026 – 05/01/2027 — orari nella locandina Unife» con link all'avviso, non orari inventati.

**Controllo incrociato (importante)**

La pagina delle sale studio, sezione «Aperture straordinarie», elenca **solo due sedi**, e non la Chimico-Biologica:

> Giurisprudenza (C.so Ercole I d'Este 44): «24, 31 dicembre 2026 e 5 gennaio 2027 dalle ore 8:30 alle 14. Dal 28 al 30 dicembre 2026 e il 4 gennaio 2027 dalle ore 8:30 alle 22.»
> Santa Maria della Consolazione (Via Mortara 94): aperture straordinarie «24, 31 dicembre 2026 e 5 gennaio 2027» 9-14 e «28-30 dicembre 2026 e 2-4 gennaio 2027» 9-22.

Le due fonti Unife non si contraddicono (riguardano sedi diverse), ma **la Chimico-Biologica non compare nella tabella delle aperture straordinarie**: la sua apertura è annunciata solo dall'avviso con la locandina. Va trattata come informazione «annunciata, orari non verificati».

**Chiusura ordinaria nello stesso periodo**: la pagina della biblioteca Chimico-Biologica indica «Giorni di chiusura: Festività natalizie 24/12/2026 - 06/01/2027», cioè un giorno in più rispetto a `endDate` dell'avviso (5 gennaio). Le due date non coincidono: **discrepanza registrata, non risolta** (vedi §4.4).

### 4.2 Biblioteca Comunale Ariostea (spazio cittadino, non Unife)

Pagine ufficiali consultate (tutte HTTP 200, sito del Servizio Biblioteche e Archivi del Comune di Ferrara):

- scheda: https://archibiblio.comune.ferrara.it/271/biblioteca-comunale-ariostea
- informazioni e orari: https://archibiblio.comune.ferrara.it/368/informazioni-e-orari («Pagina aggiornata il 12-06-2024»)
- Internet e Wi-Fi: https://archibiblio.comune.ferrara.it/681/internet-e-wifi («Pagina aggiornata il 29-03-2024»)
- avviso natalizio comunale: https://www.comune.ferrara.it/b/76192/servizio-biblioteche-e-archivi-variazioni-di-orario-per-le-festivit-na

**Indirizzo, contatti (verbatim)**

> «Via Scienze, 17 - 44121 Ferrara / tel. 0532 418200 - fax 0532 204296»
> «info.ariostea@comune.fe.it» (email di sede, in calce a tutte le pagine)
> «tel. 0532.418222  e-mail caretti.ariostea@comune.fe.it» (Sala di consultazione rari e manoscritti)
> «Sala Multimediale - Postazioni per navigazioni Internet … Tel. 0532 418216»

**Orari di apertura (verbatim)**

> «Orario di apertura della Biblioteca: dal lunedì al venerdì 9.00 - 19.00 / sabato 9.00 - 13.00»

Sala Multimediale (postazioni Internet): «dal lunedì al venerdì 9.00 - 18.45 / sabato 9.00 - 13.00».

**Spazi e servizi utili allo studio**

- La biblioteca ha **sale di lettura e consultazione** (Sala Catalogo; Sala di consultazione rari e manoscritti; area «Distribuzione» con prelievi dai depositi a orari fissi: «dal lunedì al venerdì alle ore 9,30; 10,30; 11,30; 13; 15 e 17 / sabato ore 9,30; 10,30; 11,30»).
- **Sala Multimediale** ricavata nell'ex Sala Distribuzione: «fornito di otto postazioni di lavoro»; nel complesso la biblioteca dichiara «10 postazioni wifi messe a disposizione dalla Biblioteca».
- Regole d'uso delle postazioni: «l'accesso alle postazioni internet è libero e gratuito per scopi di ricerca bibliografica»; «l'utilizzo delle postazioni Internet è riservato agli iscritti del Polo bibliotecario ferrarese»; «è fissato un limite di 1 ora, prorogabile qualora le postazioni fossero libere».
- Wi-Fi: «All'interno della Biblioteca Ariostea è possibile navigare con Emilia Romagna Wi-Fi … Per utilizzare il servizio non è necessario nessun tipo di autenticazione».

**Cosa manca (da non inventare)**

- **Non esiste, sulle pagine consultate, la dicitura «sala studio»**: la biblioteca offre sale di lettura/consultazione e una sala multimediale, non una sala studio dedicata. In app va presentata come «biblioteca con sale di lettura», non come sala studio.
- **Accessibilità**: nessuna dichiarazione di accessibilità per disabili è presente nelle pagine Ariostea consultate (a differenza di Casa Niccolini, che scrive «Accessibile ai disabili»). **Non verificabile** con le fonti disponibili.
- Orari: la pagina «informazioni e orari» riporta aggiornamento **12-06-2024**, quindi è la più vecchia delle pagine comunali usate: possibile disallineamento con l'orario reale. L'avviso natalizio (dicembre 2026) conferma però l'orario ordinario sottostante («Resta invariato il giorno di riposo settimanale delle singole sedi»).

**Nota tecnica sul dominio**: il vecchio dominio `archibiblio.comune.fe.it` non risponde più (timeout); il sito è migrato su **`archibiblio.comune.ferrara.it`**. Copia archiviata consultabile: http://web.archive.org/web/20260831120550/https://archibiblio.comune.fe.it/271/biblioteca-comunale-ariostea (HTTP 200).

### 4.3 Altre biblioteche comunali — sono spazi studio?

**Risposta breve: no, non è documentato.** Nessuna delle pagine comunali consultate contiene la dicitura «sala studio» né dichiara la destinazione d'uso a studio individuale. Sono **biblioteche di pubblica lettura** (quattro di quartiere, una per ragazzi, una al Barco), con sale di lettura e consultazione. Vanno quindi presentate come «altri spazi cittadini — biblioteche comunali», con idoneità allo studio **non confermata dalle fonti**.

I dati strutturati delle sei sedi comunali sono in `EXTRA_VENUES.json`; qui sotto le parti citabili con le fonti. Le sedi sono: Ariostea (storica centrale, §4.2), Casa Niccolini (ragazzi), Bassani (Barco), Luppi (Porotto), Tebaldi (San Giorgio), Rodari (Ferrara Sud).

| sede | indirizzo | orari (verbatim) | telefono / email | accessibilità | ultimo aggiornamento pagina |
|---|---|---|---|---|---|
| **Casa Niccolini** (per ragazzi) — https://archibiblio.comune.ferrara.it/2126/biblioteca-comunale-casa-niccolini ; orari https://archibiblio.comune.ferrara.it/2128/informazioni-e-orari | Via Romiti, 13 – 44121 Ferrara | «martedì, mercoledì e giovedì 15.00-19.00» / «martedì, mercoledì, venerdì e sabato 9.00-13.00» / «Scuole e gruppi organizzati saranno accolti su appuntamento.» | Tel 0532 418231/237 — info.niccolini@comune.fe.it | **«Accessibile ai disabili»** (unica sede comunale che lo dichiara) | scheda 09-10-2026; pagina orari 11-12-2026, con rimando a «Variazioni di orario per le festività natalizie 2026-2027» |
| **Giorgio Bassani** — https://archibiblio.comune.ferrara.it/298/biblioteca-comunale-giorgio-bassani ; orari https://archibiblio.comune.ferrara.it/463/informazioni-e-orari | via Giovanni Grosoli, 42 (Barco) 44122 Ferrara | «Lunedì: chiuso» / «Dal martedì al sabato 9.00 - 13.00» / «martedì, mercoledì e giovedì dalle 15 alle 18,30» | scheda: Tel. 0532 797414 Fax 0532 797417 — pagina orari: «tel. 0532 418280» — info.bassani@comune.fe.it | non dichiarata | 15-10-2026 |
| **Aldo Luppi** (Porotto) — https://archibiblio.comune.ferrara.it/302/biblioteca-comunale-aldo-luppi | via Arginone, 320 – 44124 Ferrara | «Lunedì chiuso» / «Martedì e Sabato 09:00-12:30 - Venerdì 15:00-19:00» / «mercoledì e giovedì 09:00-12:30/15:00-19:00» | Tel. 0532 731957 Fax 0532 731957 — bibl.porotto@comune.fe.it | non dichiarata | 16-10-2026 |
| **Dino Tebaldi** (San Giorgio) — https://archibiblio.comune.ferrara.it/303/biblioteca-comunale-dino-tebaldi-san-giorgio ; orari https://archibiblio.comune.ferrara.it/1232/informazioni-e-orari | via Ferrariola, 18 – 44124 Ferrara | «Lunedì : CHIUSO» / «Martedì : 15-18.30 (alla mattina solo su appuntamento per le scolaresche, 9-13)» / «Mercoledi : 9-13» / «Giovedì : 9-13 15-18.30» / «Venerdì : 9-13» / «Sabato : 9-13» | scheda: Tel. 0532 64215 — pagina orari: «tel.0532 418260» — bibl.sangiorgio@comune.fe.it | non dichiarata | — |
| **Gianni Rodari** (Ferrara Sud) — https://archibiblio.comune.ferrara.it/301/biblioteca-comunale-gianni-rodari ; orari https://archibiblio.comune.ferrara.it/589/informazioni-e-orari | viale Krasnodar, 102 – 44124 Ferrara | «Lunedì CHIUSO» / «Martedì 9-12:30 / 15-19» / «Mercoledì e Venerdì 9-12:30» / «Giovedì 15-19» / «Sabato 9-12:30 / 15-18» | Tel. 0532 904220 Fax 0532 91957 — bibl.rodari@comune.fe.it | non dichiarata | — |

Altre due sedi del Servizio Biblioteche compaiono nel sito ma **non sono spazi di studio**: Archivio Storico Comunale (https://archibiblio.comune.ferrara.it/272/archivio-storico-comunale-di-ferrara) e Centro Studi Bassaniani (https://archibiblio.comune.ferrara.it/2521/centro-studi-bassaniani-ferrara); per entrambe non sono pubblicati orari di apertura nelle pagine consultate, solo le chiusure natalizie nell'avviso comunale.

**Discrepanze registrate in questa sezione**

- **Doppio recapito telefonico** per Bassani (0532 797414 sulla scheda, 0532 418280 sulla pagina orari) e per Tebaldi (0532 64215 sulla scheda, 0532 418260 sulla pagina orari). Probabile numero di sede vs numero del servizio centrale: entrambi sono riportati, **non arbitrati**.
- **CAP**: la scheda Bassani scrive 44122, OSM riporta 44123 per lo stesso civico.
- **La pagina orari di Luppi è vuota**: https://archibiblio.comune.ferrara.it/1242/informazioni-e-orari risponde 200 ma non contiene orari (solo breadcrumb di navigazione). Gli orari sopra provengono dalla scheda /302.
- **Ricerca interna non funzionante** (verificato 2026-12-14): `/ricerca?q=…` e `/cerca?q=…` → 404; `/index.php/ricerca?q=…` → 200 ma restituisce sempre la homepage (43.717 byte identici per qualunque query). Non è quindi possibile certificare che non esistano altre pagine «sala studio» nel sito comunale: la verifica è stata fatta solo per navigazione e sitemap.

### 4.4 Coerenza tra «sale studio» Unife e pagine delle biblioteche Unife

Le 7 biblioteche hanno una pagina ufficiale per codice: `https://biblioteche.unife.it/SebinaOpac/library/{CODICE}` con UFEAC (Architettura), UFECB (Chimico-Biologica), UFEEC (Economia), UFESG (Giurisprudenza), UFELF (Lettere), UFEMA (Matematica), UFEST (Scientifico-Tecnologica). Tutte rispondono 200 e contengono un JSON-LD `@type: Library` con indirizzo postale, coordinate, telefono ed email.

**Coerenze confermate**

- Indirizzi: per tutte e 7 le biblioteche l'indirizzo del JSON-LD **coincide** con quello della pagina delle sale studio (es. «VIA QUARTIERI, 8», «CORSO ERCOLE I D'ESTE, 37», «VIA G. SARAGAT, 1»). Il caso Chimico-Biologica («Piazzetta Giuseppe Sgarbi, 2») è internamente coerente: la divergenza è con OSM/Google, non con la pagina delle sale studio.
- La Chimico-Biologica è l'unica con una pagina che distingue esplicitamente **orario di prestito** e **orario di accesso alle sale di lettura interne**:

> «Orario accesso alle Sale di lettura interne»: lunedì-venerdì 09:00/22:00, sabato 09:00/19:00, domenica chiuso.

**Incoerenze / punti da verificare**

1. **Matematica e Informatica — 30 minuti di scarto all'apertura.** La pagina della sala studio indica per il dipartimento «via Machiavelli 30, 8:30-18:30». La biblioteca pubblica invece un blocco intitolato proprio «**Orario sala studio e autoprestito**» (01/01/2026 – 31/12/2026): lunedì-venerdì **09:00/18:30**, sabato e domenica chiuso. Le 8:30 sono quindi l'orario del **dipartimento**, non della sala studio della biblioteca. In app: due orari distinti, oppure si sceglie quello della struttura che apre prima, dichiarandolo.
2. **Chiusura natalizia della Chimico-Biologica — un giorno di scarto.** Pagina biblioteca: «Giorni di chiusura: Festività natalizie 24/12/2026 - 06/01/2027». Avviso con locandina: `endDate` 2027-01-05. Le due fonti Unife non coincidono sull'ultimo giorno.
3. **La dicitura «sala studio» non è uniforme.** Tra le 7 pagine delle biblioteche, solo quella di Matematica usa l'espressione in un'intestazione («Orario sala studio e autoprestito»); le altre parlano di «sale di lettura», «orario di apertura», «prestito». «Sala studio» è quindi il termine ombrello della pagina riepilogativa, non la denominazione ufficiale di ogni sede: per la PWA è accettabile, ma le schede non devono attribuire a ogni sede un servizio «sala studio» formalmente dichiarato.
4. **Capienze**: non compaiono in nessuna pagina di biblioteca, solo nella pagina riepilogativa → **fonte unica**, non verificabile altrove.
5. **Orari estivi**: la Biblioteca di Matematica pubblica un «Orario reference periodo estivo» (13/07/2026 – 28/08/2026: lun 09:00-14:00, mar 13:00-17:00, mer 09:00-14:00, gio 13:00-17:00). La pagina delle sale studio non distingue periodo estivo e invernale: chi usa la PWA d'estate deve saperlo. Avviso collegato: https://biblioteche.unife.it/SebinaOpac/news/nuovi-orari-per-la-biblioteca-di-matematica-e-informatica/851

**Conclusione operativa**: le due fonti Unife sono compatibili sull'**elenco delle sedi** e sugli **indirizzi**, non sugli **orari di dettaglio**. In app gli orari vanno mostrati con la fonte e la data (es. «fonte: pagina Sale studio Unife, agg. 2026»), e le sedi con aperture straordinarie (Giurisprudenza, S. Maria della Consolazione, Chimico-Biologica) vanno marcate come «orario variabile nel periodo natalizio».

---

## 5. Dati non verificabili (elenco esplicito)

| dato | perché non è verificabile | cosa fare in app |
|---|---|---|
| Orari giorno per giorno delle aperture straordinarie della Chimico-Biologica (24/12/2026 – 05/01/2027) | pubblicati solo come immagine (locandina), nessun OCR disponibile | mostrare l'intervallo di date e linkare l'avviso; non inventare fasce orarie |
| Accessibilità della Biblioteca Ariostea | nessuna dichiarazione nelle pagine consultate | non dichiarare accessibile/inaccessibile; eventualmente «info: 0532 418200» |
| Accessibilità di Bassani, Luppi, Tebaldi, Rodari | non dichiarata | idem |
| Esistenza di altre «sale studio» comunali non elencate | ricerca interna del sito non funzionante (§4.3) | dichiarare il perimetro: «elenco basato sulle pagine consultate» |
| Capienze delle sedi Unife | fonte unica (pagina riepilogativa) | riportare con fonte, senza garanzia di aggiornamento |
| Coordinate del civico di Via Machiavelli 30, Via Mortara 94, Via Aldo Moro 22 (Cona) | OSM non ha il civico: solo centroide di via | confidenza «media»/«bassa» come in `GEO.json`; verifica sul campo |
| Punto esatto della sala studio del Polo Scientifico-Tecnologico | tre fonti a ~200 m (§2.2a) | non usare lo zoom edificio; verificare sul campo |
| Orari della Biblioteca Luppi | la pagina «informazioni e orari» dedicata è vuota | usare quelli della scheda /302 (riportati sopra) |

## 6. Elenco completo delle URL usate

| URL | esito | contenuto usato |
|---|---|---|
| https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio | 200 | fonte primaria: 18 sedi, orari, capienze, aperture straordinarie |
| https://biblioteche.unife.it/SebinaOpac/library/UFECB | 200 | JSON-LD Chimico-Biologica (Sgarbi 2, 44.8374468/11.6314165, tel, email, chiusura 24/12/2026-06/01/2027) |
| https://biblioteche.unife.it/SebinaOpac/library/UFEAC | 200 | JSON-LD Architettura (Via Quartieri 8, 44.8283179/11.6223367) |
| https://biblioteche.unife.it/SebinaOpac/library/UFEEC | 200 | JSON-LD Economia (Via Voltapaletto 11, 44.8356262/11.6224743) |
| https://biblioteche.unife.it/SebinaOpac/library/UFESG | 200 | JSON-LD Giurisprudenza (C.so Ercole I d'Este 37, 44.8448027/11.6223946) |
| https://biblioteche.unife.it/SebinaOpac/library/UFELF | 200 | JSON-LD Lettere (Via Savonarola 27, 44.8325989/11.6276149) |
| https://biblioteche.unife.it/SebinaOpac/library/UFEMA | 200 | JSON-LD Matematica (Via Machiavelli 30, 44.8386137/11.6298936) + «Orario sala studio e autoprestito» |
| https://biblioteche.unife.it/SebinaOpac/library/UFEST | 200 | JSON-LD Scientifico-Tecnologica (Via Saragat 1, 44.83275/11.597264) |
| https://biblioteche.unife.it/SebinaOpac/news/aperture-straordinarie-festivita-natalizie/1116 | 200 | avviso Event 24/12/2026-05/01/2027 + locandina (orari solo immagine) |
| https://biblioteche.unife.it/SebinaOpac/news/nuovi-orari-per-la-biblioteca-di-matematica-e-informatica/851 | 200 (link) | riferimento agli orari estivi della biblioteca di Matematica |
| https://archibiblio.comune.ferrara.it/271/biblioteca-comunale-ariostea | 200 | scheda Ariostea |
| https://archibiblio.comune.ferrara.it/368/informazioni-e-orari | 200 | orari Ariostea, sale, contatti (agg. 12-06-2024) |
| https://archibiblio.comune.ferrara.it/681/internet-e-wifi | 200 | Wi-Fi e postazioni Internet Ariostea (agg. 29-03-2024) |
| https://archibiblio.comune.ferrara.it/2126/biblioteca-comunale-casa-niccolini | 200 | scheda Casa Niccolini (agg. 09-10-2026) |
| https://archibiblio.comune.ferrara.it/2128/informazioni-e-orari | 200 | orari + «Accessibile ai disabili» Niccolini |
| https://archibiblio.comune.ferrara.it/298/biblioteca-comunale-giorgio-bassani | 200 | scheda Bassani (agg. 15-10-2026) |
| https://archibiblio.comune.ferrara.it/463/informazioni-e-orari | 200 | orari Bassani (incl. pomeridiano mar-gio 15-18.30) |
| https://archibiblio.comune.ferrara.it/302/biblioteca-comunale-aldo-luppi | 200 | scheda + orari Luppi (agg. 16-10-2026) |
| https://archibiblio.comune.ferrara.it/1242/informazioni-e-orari | 200 ma **vuota** | nessun orario pubblicato |
| https://archibiblio.comune.ferrara.it/303/biblioteca-comunale-dino-tebaldi-san-giorgio | 200 | scheda Tebaldi |
| https://archibiblio.comune.ferrara.it/1232/informazioni-e-orari | 200 | orari Tebaldi (mattina solo scolaresche) |
| https://archibiblio.comune.ferrara.it/301/biblioteca-comunale-gianni-rodari | 200 | scheda Rodari |
| https://archibiblio.comune.ferrara.it/589/informazioni-e-orari | 200 | orari Rodari |
| https://archibiblio.comune.ferrara.it/272/archivio-storico-comunale-di-ferrara | 200 | Archivio Storico (non spazio studio) |
| https://archibiblio.comune.ferrara.it/2521/centro-studi-bassaniani-ferrara | 200 | Centro Studi Bassaniani (non spazio studio) |
| https://www.comune.ferrara.it/b/76192/servizio-biblioteche-e-archivi-variazioni-di-orario-per-le-festivit-na | 200 | avviso comunale variazioni orario natalizie 2026-2027 (tutte le sedi comunali) |
| http://web.archive.org/web/20260831120550/https://archibiblio.comune.fe.it/271/biblioteca-comunale-ariostea | 200 | copia archiviata del vecchio dominio comunale |
| https://nominatim.openstreetmap.org/search | 200 | geocodifica di tutte le sedi e dei POI |

Fine documento. I dati numerici citati corrispondono a `GEO.json` e `EXTRA_VENUES.json` nella stessa cartella.
