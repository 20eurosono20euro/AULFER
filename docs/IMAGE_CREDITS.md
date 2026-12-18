# Crediti delle immagini

Tutte le fotografie pubblicate da **Ferrara Study Map** provengono da Wikimedia Commons, con licenza verificata una per una (ultimo controllo: 15 dicembre 2026). Questo documento elenca autore, licenza, pagina di origine e uso di ogni immagine, le sedi senza foto e la procedura per sostituirne una.

Nessuna immagine è generata, acquistata o presa da motori di ricerca. Non ci sono foto di repertorio presentate come sale studio. Il dettaglio della ricerca, delle licenze verificate e dei limiti (nessuna verifica visiva delle immagini) è in `research/photos/PHOTO_NOTES.md`.

## Come vengono usate

| Posizione | File | Formato |
| --- | --- | --- |
| Scheda della sede, immagine grande | public/photos/<slug>-1200.webp | WebP, 1200 px di lato maggiore |
| Elenco e mappa, miniatura | public/photos/<slug>-160.webp | WebP, 160 px di lato maggiore (revisione 13: 13 file, ~68 KB; 10 richieste in lista ~50 KB invece di ~409 KB) |
| Scheda, foto media | public/photos/<slug>-640.webp | WebP, 640 px di lato maggiore |
| Originale di lavoro, non pubblicato | research/photos/raw/<slug>.jpg | JPEG scaricato da Commons |

Le immagini sono derivate dagli originali: ridimensionate mantenendo le proporzioni e convertite in WebP; dal 18/12/2026 (revisione 13) esistono anche le miniature 160 px (`public/photos/<slug>-160.webp`, 13 file, ~68 KB, generate da `scripts/build-photo-thumbs.mjs` / `npm run photos:thumbs`), usate in elenco e mappa. La modifica è dichiarata in ogni scheda («Ridimensionata e convertita in WebP per il web») ed è compatibile con le licenze CC BY-SA e CC0. Le immagini non sono precaricate dal service worker: vengono messe in cache alla prima visualizzazione (cache fsm-photos, 40 voci, 30 giorni). Nel dataset il campo width conserva 1600 px per tutte le foto, mentre i file pubblicati sono larghi 1200 px: è un'incongruenza nota, senza effetto sul layout perché le proporzioni coincidono.

## Foto pubblicate

Le didascalie sono quelle mostrate nell'app. Il soggetto è l'edificio o il complesso che ospita la sede: **nessuna foto è presentata come la sala studio**, nemmeno quando è un interno. La dichiarazione si basa sulle descrizioni e sulle categorie Commons, non su un esame visivo delle immagini: i dettagli sono in `research/photos/PHOTO_NOTES.md` (§0 e §6).

| Sede o punto | Id nel dataset | Soggetto | Tipo | Autore | Licenza | Pagina Commons |
| --- | --- | --- | --- | --- | --- | --- |
| Biblioteca di Architettura | biblioteca-architettura | Interno di Palazzo Tassoni Estense, ingresso da via Quartieri 8 | interno | Sistema Bibliotecario dell'Università di Ferrara | CC BY-SA 4.0 | [pagina](https://commons.wikimedia.org/wiki/File:Biblioteca_di_Architettura_dell'università_di_Ferrara.jpg) |
| Biblioteca Chimico-Biologica | biblioteca-chimico-biologica | Ex chiesa di Santa Maria delle Grazie, piazzetta Sgarbi 2 | esterno | Cristina Baldi - Sistema Bibliotecario dell'Università di Ferrara | CC BY-SA 4.0 | [pagina](https://commons.wikimedia.org/wiki/File:Chiesa_di_S_Maria_delle_Grazie_(1501).jpg) |
| Biblioteca di Economia | biblioteca-economia | Palazzo Bevilacqua Costabili, via Voltapaletto 11 | esterno | Sistema Bibliotecario dell'Università di Ferrara | CC BY-SA 4.0 | [pagina](https://commons.wikimedia.org/wiki/File:Facciata,_Palazzo_Bevilacqua_Costabili.jpg) |
| Biblioteca di Giurisprudenza | biblioteca-giurisprudenza | Palazzo Trotti-Mosti, corso Ercole I d'Este | esterno | Sistema Bibliotecario dell'Università di Ferrara | CC BY-SA 4.0 | [pagina](https://commons.wikimedia.org/wiki/File:Palazzo_Trotti-Mosti_(1493)_-_Ferrara.jpg) |
| Biblioteca di Lettere e Filosofia | biblioteca-lettere | Palazzo Tassoni Mirogli, via Savonarola 27 | esterno | Lungoleno | CC BY-SA 4.0 | [pagina](https://commons.wikimedia.org/wiki/File:01_Palazzo_Tassoni_Mirogli.jpg) |
| Dipartimento di Architettura | dipartimento-architettura | Palazzo Tassoni Estense, via della Ghiara 36 | esterno | Sistema Bibliotecario dell'Università di Ferrara | CC BY-SA 4.0 | [pagina](https://commons.wikimedia.org/wiki/File:Palazzo_Tassoni_Estense_(1482)_-_Ferrara.jpg) |
| Dipartimento di Economia e Management | dipartimento-economia | Palazzo Bevilacqua Costabili, via Voltapaletto 11 | esterno | Threecharlie | CC BY-SA 4.0 | [pagina](https://commons.wikimedia.org/wiki/File:Palazzo_Bevilacqua_Costabili_(Ferrara).JPG) |
| Dipartimento di Giurisprudenza | dipartimento-giurisprudenza | Prospetto di Palazzo Trotti Mosti, corso Ercole I d'Este | esterno | Lungoleno | CC BY-SA 4.0 | [pagina](https://commons.wikimedia.org/wiki/File:01_Palazzo_Trotti_Mosti.jpg) |
| Complesso Santa Maria della Consolazione | complessi-santa-maria | Facciata della chiesa di Santa Maria della Consolazione, via Mortara 94 | esterno | Nicola Quirico | CC BY-SA 4.0 | [pagina](https://commons.wikimedia.org/wiki/File:Facciata,_Chiesa_Santa_Maria_della_Consolazione,_Ferrara.jpg) |
| Darsena City | darsena-city | Residenza universitaria Darsena City, via Darsena 73 | esterno | Nick Chase | Public domain | [pagina](https://commons.wikimedia.org/wiki/File:Darsena_City.JPG) |
| Duomo (punto di interesse) | duomo | Facciata della cattedrale di San Giorgio | esterno | 3impact | CC0 | [pagina](https://commons.wikimedia.org/wiki/File:Cattedrale_di_San_Giorgio_a_Ferrara.jpg) |
| Castello Estense (punto di interesse) | castello-estense | Castello Estense, centro storico | esterno | Vanni Lazzari | CC BY-SA 4.0 | [pagina](https://commons.wikimedia.org/wiki/File:A_Ferrara_il_Castello_Estense.jpg) |
| Stazione ferroviaria (punto di interesse) | stazione | Edificio della stazione di Ferrara | esterno | Palickap | CC BY-SA 4.0 | [pagina](https://commons.wikimedia.org/wiki/File:Ferrara,_stazione.jpg) |

Riepilogo delle 13 immagini pubblicate: 11 CC BY-SA 4.0, 1 CC0, 1 pubblico dominio. Esiste inoltre una quattordicesima foto disponibile (CC BY-SA 3.0) che non è pubblicata: vedi «Foto disponibile ma non pubblicata». Nessuna immagine con licenza «non commerciale» o «solo uso didattico», che sarebbero incompatibili con un progetto pubblico.

### Originali e nomi dei file

Gli originali stanno in `research/photos/raw/`. Per tre sedi il nome del file non coincide con lo slug usato nell'app, perché il dataset usa un id diverso da quello della ricerca: la corrispondenza è nella tabella `ALIASES` di `scripts/build_photos.py`.

| Slug nell'app | File originale |
| --- | --- |
| complessi-santa-maria | santa-maria-consolazione.jpg |
| duomo | duomo-ferrara.jpg |
| stazione | stazione-ferrara.jpg |

Gli altri originali hanno il nome dello slug: biblioteca-architettura, biblioteca-chimico-biologica, biblioteca-economia, biblioteca-giurisprudenza, biblioteca-lettere, dipartimento-architettura, dipartimento-economia, dipartimento-giurisprudenza, castello-estense, darsena-city.

Le associazioni sono definite in `scripts/build_photos.py` (`ALIASES` e `CAPTIONS`): è quello l'unico punto in cui il nome del file di origine viene collegato alla sede.

## Verifica delle licenze

Le licenze dei 14 record sono state ricontrollate a macchina il **15 dicembre 2026** interrogando l'API di Wikimedia Commons per ogni file: licenza restituita, URL della licenza, obbligo di attribuzione, restrizioni, autore e testo d'uso. Esito: nessuna divergenza rispetto a `research/photos/PHOTOS.json` e tutte le pagine dei file raggiungibili (HTTP 200). La verifica riguarda licenza e raggiungibilità del file, non l'identificazione del soggetto: quella si basa su descrizioni, categorie e uso sulle wiki. Dettagli, URL e limiti in `research/photos/PHOTO_NOTES.md` (§0, §4, §5).

## Attribuzione nell'interfaccia

La scheda della sede mostra:

- l'immagine grande con la didascalia italiana e il credito sintetico («Autore — Licenza») sotto la foto;
- una sezione Crediti foto con titolo originale, autore, licenza collegata alla pagina della licenza, collegamento alla pagina Commons e la dichiarazione delle modifiche.

L'elenco e i popup usano miniature senza testo alternativo (alt vuoto) perché sono decorative: il nome della sede è già nel testo. L'immagine grande ha come testo alternativo la didascalia, non una descrizione inventata della sala.

## Sedi e punti senza foto

Nessuna immagine verificata per: Biblioteca di Matematica e Informatica, Biblioteca Scientifico-Tecnologica, Dipartimento di Matematica e Informatica, Dipartimento di Studi Umanistici, Polo Chimico Biomedico, Polo degli Adelardi, Polo Didattico di Cona, Polo Scientifico-Tecnologico, e per il punto di interesse Lidl di via Oroboni.

Il motivo è sempre lo stesso: su Commons non esiste una foto dell'edificio con licenza verificabile, oppure esiste solo la facciata di un palazzo che ospita più sedi e attribuirla a una sola sarebbe fuorviante. In questi casi l'interfaccia non mostra segnaposto ingannevoli: la scheda funziona senza immagine. La foto mancante non è un dato mancante e non viene segnalata come errore.

## Foto disponibile ma non pubblicata

Esiste un'immagine di Palazzo Paradiso, sede della Biblioteca comunale Ariostea (autore Tommaso Trombetta, CC BY-SA 3.0, 1947x3001, [pagina Commons](https://commons.wikimedia.org/wiki/File:Facciata_Palazzo_Paradiso_1.JPG)). È stata esclusa perché la Biblioteca Ariostea non è una sala studio Unife e non compare nel dataset. Il file resta in research/photos/raw/biblioteca-ariostea.jpg e non viene convertito in WebP.

## Come sostituire una foto

1. Scaricare l'originale dalla pagina Commons e verificare che la licenza sia tra quelle ammesse: pubblico dominio, CC0, CC BY 2.0/3.0/4.0, CC BY-SA 2.0/3.0/4.0. **Non** sono ammesse le versioni 2.1 e 2.5, né le licenze NC o ND. Annotare autore, titolo, licenza e URL della pagina.
2. Salvare l'originale in research/photos/raw/ con il nome dello slug della sede.
3. Aggiungere o aggiornare la voce in research/photos/PHOTOS.json con venueSlug, commonsTitle, pageUrl, fileUrl, license, licenseUrl, author, credit, width, height e una nota che giustifichi la scelta.
4. Scrivere in scripts/build_photos.py la didascalia italiana (CAPTIONS): deve dire che cosa mostra la foto, senza far credere che sia la sala studio.
5. Eseguire npm run data:photos: rigenera le due WebP, aggiorna il campo photo in data/venues.json e non tocca gli altri campi.
6. Controllare che la nuova immagine abbia proporzioni e dimensioni ragionevoli e che il credito compaia nella scheda.
7. Se la foto precedente era in cache nel service worker, la cache fsm-photos può continuare a mostrarla per un po': la cache va invalidata cambiando il nome del file o la versione del service worker.
8. Aggiornare questa pagina con la nuova riga e, se la vecchia foto non è più usata, rimuoverla dall'elenco.

Per rimuovere una foto senza sostituirla: togliere il campo photo dal dataset (o metterlo a null), cancellare le due WebP, aggiornare questa pagina. La scheda continua a funzionare.

## Avvertenza sulle licenze

Le foto CC BY-SA sono opere derivate distribuite con la stessa licenza: chi riusa le WebP prodotte da questo progetto deve rispettare la licenza della singola foto (CC BY-SA 4.0 per tutte le pubblicate), citare l'autore e la licenza e mantenere la stessa licenza. Le foto CC0 e di pubblico dominio non impongono condizioni, ma l'attribuzione è comunque mantenuta per correttezza. Le licenze delle singole immagini non si estendono al codice del progetto, che ha licenza propria.
