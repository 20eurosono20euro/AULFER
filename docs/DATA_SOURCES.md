# Fonti dei dati

Ogni dato pubblicato da **Ferrara Study Map** deve poter essere ricondotto a una fonte leggibile e citabile. Questo documento elenca le fonti usate, che cosa ciascuna documenta, che cosa non è stato possibile verificare e le date di consultazione.

Riferimento temporale: **10 dicembre 2026** (data dichiarata dalla pagina delle sale studio quando il dataset è stato compilato). Il dataset è stato generato il **15 dicembre 2026**; l'ultima verifica delle fonti è del **15 dicembre 2026**, quando la pagina delle sale studio dichiarava «ultimo aggiornamento: 15/12/2026». Le pagine possono cambiare in qualsiasi momento.

Le due date non vanno confuse: la **validità** dei dati è quella dell'ultima lettura (15/12/2026); `meta.generatedAt` in `data/venues.json` è stato allineato a **2026-12-15** il 18/12/2026, insieme all'aggiornamento delle chiusure natalizie e degli URL (vedi sotto). Le date di consultazione delle singole fonti restano quelle reali (14–15/12/2026).

## Le tre fonti primarie

Il dataset dichiara in meta.primarySources tre riferimenti. Nessuna fonte secondaria, nessun aggregatore commerciale, nessuna voce enciclopedica.

| Fonte | URL | Cosa fornisce | Limiti |
| --- | --- | --- | --- |
| Unife — Le sale studio di Unife (pagina ufficiale; «ultimo aggiornamento: 15/12/2026» alla data della verifica) | https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio | Elenco delle sale studio con sedi, posti, orari e servizi; è la fonte unica per dipartimenti, poli e sedi esterne | Pagina unica, tabelle lunghe; gli orari sono pubblicati come testo, non come dati strutturati. La vecchia forma `…/CMSPageWidget/SALE-STUDIO?locale=it` non è più valida (risponde con un errore) |
| MyBiblioUnife — schede delle biblioteche | https://biblioteche.unife.it/ | Schede delle singole biblioteche, con indirizzo, contatti, orario e, nella pagina, dati strutturati JSON-LD | Una pagina per biblioteca; l'URL contiene il nome e un codice, quindi va copiato per intero |
| MyBiblioUnife — Aperture straordinarie festività natalizie | https://biblioteche.unife.it/SebinaOpac/news/aperture-straordinarie-festivita-natalizie/1116?locale=it | Aperture straordinarie e chiusure del periodo natalizio 2026-2027 | Annuncio puntuale: vale solo per le date indicate e non sostituisce l'orario ordinario |

Le biblioteche hanno **due** fonti associate (la scheda MyBiblioUnife e la pagina delle sale studio), i dipartimenti e le sedi esterne **una sola** (la pagina delle sale studio, rispettivamente tabelle «Dipartimenti e Poli» e «Sedi esterne»). La differenza è reale e non va appiattita: per i dipartimenti non esiste una scheda MyBiblioUnife dedicata.

## Che cosa documenta ogni campo

| Campo del dataset | Fonte | Note |
| --- | --- | --- |
| nome, nome_breve | Pagina delle sale studio; scheda MyBiblioUnife | Il nome breve è una sintesi redazionale, non una denominazione ufficiale |
| indirizzo | Scheda MyBiblioUnife o pagina delle sale studio | Riportato con via, civico e CAP; il piano è indicato solo quando la fonte lo specifica |
| categoria | Deduzione dalla fonte (biblioteca, dipartimento, sede esterna) | I quattro poli sono classificati dipartimento perché la fonte li elenca in quella tabella |
| gestore | Pagina delle sale studio / scheda | Università di Ferrara o ente indicato dalla fonte |
| sale, posti | Pagina delle sale studio | Somma dei posti per sala; nessuna stima: dove il numero non c'è, il campo manca |
| orario settimanale | Scheda MyBiblioUnife (biblioteche) o pagina delle sale studio (dipartimenti, sedi esterne) | Fasce multiple per giorno mantenute come pubblicate |
| periodi | Scheda o pagina, quando l'orario è pubblicato a periodi (per esempio estate) | Etichetta del periodo ripresa dalla fonte |
| chiusure | Pagina delle sale studio, annuncio natalizio | Solo chiusure esplicitamente pubblicate |
| aperture straordinarie | Annuncio «Aperture straordinarie festività natalizie» | Elenco di date e fasce così come pubblicato |
| validità dell'orario | Data dell'orario pubblicato sulla fonte | Per le biblioteche è l'intervallo indicato nella scheda; per i dipartimenti è «orario corrente pubblicato al 14/12/2026» |
| accessibilità, wifi, climatizzazione, prese, regole di accesso | Scheda o pagina delle sale studio | Valori yes / no / partial / unknown; unknown significa «non indicato», mai «assente» |
| telefono, email, sito | Scheda MyBiblioUnife | Solo se pubblicati; nessun contatto dedotto |
| coordinate | JSON-LD della scheda (biblioteche, alcuni dipartimenti) o OpenStreetMap/Nominatim (gli altri) | Precisione dichiarata per ogni sede: edificio, civico, complesso, piazza |
| foto | Wikimedia Commons | Autore, licenza e pagina di origine verificati a mano; dettagli in [IMAGE_CREDITS.md](IMAGE_CREDITS.md) |
| note | Redazionali | Spiegano ambiguità della fonte, mai dati inventati |

## Le fonti sede per sede

Gli URL sono quelli salvati in sources[] dentro data/venues.json, senza modifiche. La colonna «Scheda» rimanda alla pagina della singola biblioteca, dove esiste.

| Sede | Posti | Fonte dell'orario | Scheda | Precisione | Orario valido fino al |
| --- | --- | --- | --- | --- | --- |
| Biblioteca di Architettura | 68 | MyBiblioUnife | [scheda](https://biblioteche.unife.it/SebinaOpac/library/BIBLIOTECA%20DI%20ARCHITETTURA/UFEAC) | edificio | 31/12/2026 |
| Biblioteca Chimico-Biologica S. Maria delle Grazie | 137 | MyBiblioUnife | [scheda](https://biblioteche.unife.it/SebinaOpac/library/BIBLIOTECA%20CHIMICO-BIOLOGICA%20S.M.%20DELLE%20GRAZIE/UFECB) | edificio | 23/12/2026 |
| Biblioteca di Economia | 134 | MyBiblioUnife | [scheda](https://biblioteche.unife.it/SebinaOpac/library/BIBLIOTECA%20DI%20ECONOMIA/UFEEC) | edificio | 23/12/2026 |
| Biblioteca di Giurisprudenza | 89 | MyBiblioUnife | [scheda](https://biblioteche.unife.it/SebinaOpac/library/BIBLIOTECA%20DI%20GIURISPRUDENZA/UFESG) | edificio | 23/12/2026 |
| Biblioteca di Lettere e Filosofia | 21 | MyBiblioUnife | [scheda](https://biblioteche.unife.it/SebinaOpac/library/BIBLIOTECA%20DI%20LETTERE%20E%20FILOSOFIA/UFELF) | edificio | 31/12/2026 |
| Biblioteca di Matematica e Informatica | 24 | MyBiblioUnife | [scheda](https://biblioteche.unife.it/SebinaOpac/library/BIBLIOTECA%20DI%20MATEMATICA%20E%20INFORMATICA/UFEMA) | edificio | 31/12/2026 |
| Biblioteca Scientifico-Tecnologica | 16 | MyBiblioUnife | [scheda](https://biblioteche.unife.it/SebinaOpac/library/BIBLIOTECA%20SCIENTIFICO-TECNOLOGICA/UFEST) | edificio | 31/12/2026 |
| Dipartimento di Architettura | 23 | Le sale studio, tabella Dipartimenti e Poli | [tabella](https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio) | civico | 31/12/2026 |
| Dipartimento di Economia e Management | 104 | Le sale studio, tabella Dipartimenti e Poli | [tabella](https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio) | edificio | 31/12/2026 |
| Dipartimento di Giurisprudenza | 56 | Le sale studio, tabella Dipartimenti e Poli | [tabella](https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio) | civico | 31/12/2026 |
| Dipartimento di Matematica e Informatica | 132 | Le sale studio, tabella Dipartimenti e Poli | [tabella](https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio) | edificio | 31/12/2026 |
| Dipartimento di Studi Umanistici | 44 | Le sale studio, tabella Dipartimenti e Poli | [tabella](https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio) | civico | 31/12/2026 |
| Polo Chimico Biomedico | 56 | Le sale studio, tabella Dipartimenti e Poli | [tabella](https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio) | civico | 31/12/2026 |
| Polo degli Adelardi | 70 | Le sale studio, tabella Dipartimenti e Poli | [tabella](https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio) | civico | 31/12/2026 |
| Polo Didattico di Cona | 370 | Le sale studio, tabella Dipartimenti e Poli | [tabella](https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio) | edificio | 31/12/2026 |
| Polo Scientifico-Tecnologico | 112 | Le sale studio, tabella Dipartimenti e Poli | [tabella](https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio) | edificio | 31/12/2026 |
| Complesso Santa Maria della Consolazione | 99 | Le sale studio, tabella Sedi esterne | [tabella](https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio) | complesso | 31/12/2026 |
| Darsena City | 80 | Le sale studio, tabella Sedi esterne | [tabella](https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio) | civico | 31/12/2026 |

Le date di fine validità non sono uniformi: tre sedi (Chimico-Biologica, Economia, Giurisprudenza) chiudono l'orario il 23 dicembre 2026 e non pubblicano un orario successivo. Per quelle sedi l'app mostra «Orari da verificare» dal 24 dicembre, invece di prolungare d'ufficio l'orario vecchio.

## Indirizzi e geocodifica

Le coordinate non sono state ricavate a mano né stimate: provengono da due percorsi, annotati in geo.source.

- **MyBiblioUnife (JSON-LD)**: la scheda della biblioteca incorpora dati strutturati con latitudine e longitudine. Vale per 10 sedi: le sette biblioteche, il Dipartimento di Economia e Management, il Dipartimento di Matematica e Informatica e il Polo Scientifico-Tecnologico.
- **OpenStreetMap / Nominatim**: ricerca dell'indirizzo sull'API pubblica di Nominatim, con il risultato migliore accettato solo se coerente con città e via. Vale per 8 sedi.

La precisione è dichiarata: 11 sedi a livello di **edificio**, 6 a livello di **civico**, 1 a livello di **complesso** (Santa Maria della Consolazione), 0 a livello di **piazza**. La distinzione conta: un punto «civico» può cadere sull'ingresso sbagliato di un palazzo con più accessi, un punto «complesso» indica l'area e non l'ingresso.

Tre casi da tenere presenti:

- Il **Dipartimento di Giurisprudenza** è in Corso Ercole I d'Este 44 secondo la pagina delle sale studio, mentre il palazzo è noto come numero 37/44: la sede è la stessa, ma il civico non è univoco.
- Il **Polo Didattico di Cona** è in Via Aldo Moro 22, a Cona, circa 10 km dal centro: la ricerca automatica su Nominatim restituiva comuni diversi, quindi il punto è stato preso dal risultato coerente con l'indirizzo pubblicato e la precisione dichiarata è «edificio».
- La **stazione ferroviaria** non è una sede con orari: è un punto di interesse. La ricerca Nominatim per «Ferrara stazione» restituisce un elenco vuoto, quindi il punto non è tracciabile a una risposta della fonte e va trattato come riferimento grafico, non come indirizzo verificato.

## Cosa non abbiamo potuto verificare

- **Regole di accesso**: la pagina delle sale studio indica l'accesso in modo sintetico (per esempio «no» per Polo Chimico Biomedico e Polo degli Adelardi, «unknown» per Biblioteca di Architettura e Darsena City). Non è pubblicato se serva una tessera, un badge o una prenotazione, né se l'accesso sia consentito a chi non è iscritto a Unife.
- **Prese elettriche**: per tutte e 18 le sedi il valore è unknown. Nessuna fonte lo dichiara; l'app non lo deduce dalla presenza di aule informatiche.
- **Politica nei giorni festivi**: holidayPolicy è unknown per tutte le sedi. Le fonti non dicono se nei festivi la sala chiuda o segua l'orario domenicale; il motore tratta quindi il caso come «orario non indicato» invece di indovinare.
- **Orari oltre il 23 o il 31 dicembre 2026**: le fonti consultate non pubblicano l'orario 2027. Le validità sono quelle dichiarate, non una scadenza scelta da noi.
- **Aperture straordinarie oltre il periodo natalizio**: l'annuncio riguarda le festività 2026-2027; non è detto che la formula si ripeta.
- **Capienze effettive**: i posti sono quelli dichiarati (1.635 in totale). Non sono stati contati sul posto e non è verificato che tutte le postazioni siano utilizzabili (sedute, tavoli, presa).
- **Stato dei servizi**: climatizzazione, wifi e accessibilità sono quelli dichiarati dalla fonte. Non c'è una verifica sul campo della copertura wifi o dell'effettiva accessibilità di bagni e percorsi.
- **Coerenza tra scheda e pagina delle sale studio**: per le biblioteche le due fonti potrebbero non essere allineate (per esempio un'orario aggiornato in scheda e non nella pagina delle sale studio, o viceversa). L'orario settimanale è preso dalla scheda, le aperture straordinarie dall'annuncio; non è stato stabilito con una fonte terza quale versione valga in caso di disaccordo. Un caso noto: l'apertura del sabato della Chimico-Biologica risulta valida dal 1 ottobre 2026 al 1 ottobre 2027, quindi oltre la validità dichiarata dell'orario.
- **Numeri di telefono ed email**: presi dalle schede, non richiamati per verificarne l'attualità.
- **Coordinate dei punti di interesse** (6 POI: Duomo, Castello, Palazzo dei Diamanti, Palazzo della Ragione, Palazzo Municipale, Stazione): Duomo, Castello e Stazione da Nominatim/JSON-LD (stessa avvertenza delle sedi); i tre palazzi dal **footprint OSM** usato per i modelli 3D (`data/landmarks.json`, ODbL). Il Lidl di via Oroboni, presente fino alla revisione 13, è stato rimosso il 19/12/2026 su richiesta del committente e sostituito dai tre palazzi.

## Fonti istituzionali consultate

| Fonte | Che cosa fornisce | Consultata |
| --- | --- | --- |
| Unife — «Le sale studio di Unife» | Sedi, posti, orari e servizi di dipartimenti, poli e sedi esterne; dichiara «ultimo aggiornamento: 15/12/2026» | 15/12/2026 |
| Schede MyBiblioUnife (UFEAC, UFECB, UFEEC, UFESG, UFELF, UFEMA, UFEST) | Orario settimanale delle biblioteche, chiusure dichiarate, indirizzo, contatti, dati strutturati JSON-LD | 14–15/12/2026 |
| Unife — avviso «Aperture straordinarie - Festività natalizie» (news 1116) | Aperture e chiusure del periodo 24/12/2026 – 05/01/2027; gli orari sono nel testo HTML, non solo nella locandina | 15/12/2026 |
| Comune di Ferrara — «Variazioni di orario per le festività natalizie 2026-2027» | Orari natalizi delle 6 biblioteche comunali (spazi fuori dal dataset) | 14/12/2026 |
| Comune di Ferrara — pagine `archibiblio.comune.ferrara.it` | Schede, orari, servizi, contatti e accessibilità delle biblioteche comunali | 14/12/2026 |
| OpenStreetMap / Nominatim | Coordinate delle sedi senza dati strutturati, con confidenza dichiarata | 14/12/2026 |
| Wikimedia Commons | Fotografie, con autore, licenza e pagina di origine (dettagli in [IMAGE_CREDITS.md](IMAGE_CREDITS.md)) | 14/12/2026 |

Le verifiche sono state fatte sul testo HTML delle pagine (User-Agent dichiarato, pausa tra le richieste). Nessuna immagine è stata interpretata: il modello di questa revisione non ha input visivo e non era disponibile un OCR.

## Divergenze note tra fonti

| Dato | Valore A | Valore B | Trattamento nel dataset | Stato |
| --- | --- | --- | --- | --- |
| Indirizzo Biblioteca Chimico-Biologica | «Piazzetta Giuseppe Sgarbi, 2» (scheda e JSON-LD Unife) | via Fossato di Mortara 17/19 (mappe commerciali e OpenStreetMap) | Mostrato l'indirizzo istituzionale; coordinate dal JSON-LD | segnalato |
| Civico Dipartimento di Giurisprudenza | 37 (scheda della biblioteca) | 44 (pagina delle sale studio) | È lo stesso palazzo: nella tabella compare 44 come pubblicato, la scheda dice 37 | segnalato |
| CAP Biblioteca Bassani (sede comunale) | 44122 (sito comunale) | 44123 (OpenStreetMap) | Usato il CAP del sito; la sede comunale non è tra le 18 | segnalato |
| CAP della sede di Borgo Punta | 44123 (scheda Unife) | 44121 (altre fonti) | Mantenuto il CAP della fonte istituzionale | segnalato |
| Punto della sala studio del Polo Scientifico-Tecnologico | Via Saragat 1 (JSON-LD) | circa 200 m di distanza in Google e OpenStreetMap | Coordinate del civico, precisione «edificio»: non usare lo zoom edificio per indicare la sala | da verificare sul campo |
| Orari estivi Biblioteca di Matematica | assenti nella pagina riepilogativa | citati nella news 851 | Nessun orario estivo inventato: il periodo non documentato resta scoperto | limite documentato |
| Finestra delle aperture natalizie | chiusura dichiarata dalle schede: 24/12/2026 – 06/01/2027 | avviso 1116: ultimo giorno 05/01/2027, riapertura 07/01/2027 | Non è un errore di un giorno: la scheda dichiara la chiusura dei **servizi** (prestito e consultazione), l'avviso l'apertura delle **sale studio**. Nel resolver le aperture straordinarie hanno precedenza sulle chiusure | interpretato — vedi [CHRISTMAS_2026.md](../research/notes/CHRISTMAS_2026.md) |
| Chiusure natalizie di Dipartimento di Giurisprudenza e Complesso S. Maria della Consolazione | pubblicate dalla pagina delle sale studio (25–27/12/2026, 1–3/1/2027, 6/1/2027; 25–27/12/2026, 1 e 6/1/2027) | prima **assenti** in `data/venues.json` | Aggiunte nel dataset il 18/12/2026 (`hours.closures` delle due sedi); il resolver ora mostra «Chiuso» in quei giorni, mentre le aperture straordinarie (24, 28–30, 31/12, 4–5/1) restano prioritarie | **risolto** (18/12/2026) |
| Denominazione degli spazi | «sala studio» nelle pagine Unife | «sale di lettura» in alcune schede | Mantenuta la denominazione della fonte per ogni sala | segnalato |

## I sette limiti dichiarati nel dataset

`data/sources.json` (`limitations`) elenca sette limiti. Sono riportati qui come dichiarati, perché sono il perimetro di ciò che il dataset non sa:

1. Le fotografie non sono state ispezionate visivamente: la selezione si basa su titolo, descrizione, categorie e licenza della pagina Commons. Cinque record hanno confidenza «media».
2. Le modalità di accesso alle sale studio non sono pubblicate: il campo è «non indicato», mai «no».
3. Le prese elettriche non sono documentate: il campo è «non indicato».
4. Le capienze provengono da un'unica fonte (pagina riepilogativa Unife) e non sono verificate sul campo.
5. Le coordinate di alcuni civici (Via Machiavelli 30, Via Mortara 94, Via Aldo Moro 22) hanno confidenza media o bassa perché OpenStreetMap non contiene il civico.
6. Le biblioteche comunali non sono sale studio: compaiono come «altri spazi» con orari e servizi, non nel conteggio dei posti.
7. Nessun test su iPhone o Safari reale: le verifiche sono state eseguite in Chromium headless.

I punti 1–7 sono coerenti con la sezione «Cosa non abbiamo potuto verificare» qui sopra, che li racconta per esteso.

## Voci verificate e voci ancora da verificare

**Verificate sulle fonti (15/12/2026):** orari settimanali delle sette biblioteche; chiusure natalizie delle sette biblioteche; aperture straordinarie di Biblioteca Chimico-Biologica, Dipartimento di Giurisprudenza e Complesso di S. Maria della Consolazione; ripartizione dei posti; indirizzi istituzionali; coordinate con la precisione dichiarata; date di validità degli orari.

**Ancora da verificare o non documentate:**

- numeri di telefono ed email: presi dalle schede, non richiamati;
- accessibilità dichiarata (mai verificata sul campo) e accessibilità delle sedi comunali diverse da Casa Niccolini («non indicato»);
- prese elettriche, stato dei servizi, effettiva disponibilità di tutti i posti;
- regole d'accesso (tessera, badge, prenotazione, apertura a chi non è iscritto a Unife): non pubblicate;
- comportamento nei giorni festivi (`holidayPolicy` «non indicato» per tutte le 18 sedi);
- orari oltre il 6 gennaio 2027: nessuna fonte li pubblica;
- locandina PNG dell'avviso natalizio: non letta (nessun OCR); non necessaria, perché gli orari sono nel testo;
- coordinate della Biblioteca Dino Tebaldi (sede comunale, fuori dalle 18): solo a livello di via;
- pagine comunali con date di aggiornamento eterogenee (Ariostea 2024) e la pagina orari della Biblioteca Luppi vuota.

## Verifiche puntuali

- Le due forme dell'URL dell'avviso 1116 (con e senza `?locale=it`) restituiscono lo stesso testo; la variante `…/CMSPageWidget/news/…` non è valida.
- La vecchia forma `…/CMSPageWidget/SALE-STUDIO?locale=it` non risponde più: l'URL corretto è quello in tabella.
- Il dominio `archibiblio.comune.fe.it` non risponde più; le pagine comunali vivono su `archibiblio.comune.ferrara.it`, l'avviso natalizio su `comune.ferrara.it`.
- Dettaglio completo della verifica natalizia, con citazioni letterali: [CHRISTMAS_2026.md](../research/notes/CHRISTMAS_2026.md). Valutazione delle 6 sedi comunali: [EXTRA_VENUES_DECISION.md](../research/notes/EXTRA_VENUES_DECISION.md).


## Come si aggiorna

1. Rileggere le fonti primarie — pagina delle sale studio, schede delle biblioteche, avviso natalizio — e annotare la data di consultazione di ciascuna.
2. Correggere data/venues.json, non l'interfaccia: l'app legge solo il dataset.
3. Se cambia l'orario, aggiornare anche validità, fonte e verifiedAt; se una sede non pubblica più l'orario, la validità non va allungata.
4. Se la modifica nasce da una segnalazione, la segnalazione va chiusa solo dopo la verifica e la correzione va tracciata con la nuova fonte.
5. Le fonti non raggiungibili vanno segnalate, non sostituite con una fonte commerciale.
6. Aggiornare anche data/sources.json (note, divergenze, limitazioni) e questo documento: le tre cose devono raccontare la stessa verifica.
