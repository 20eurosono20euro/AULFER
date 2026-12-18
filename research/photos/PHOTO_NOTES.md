# Foto delle sedi e dei punti di interesse — note di ricerca e verifica

| Voce | Dettaglio |
| --- | --- |
| Ricerca delle candidate | 14 dicembre 2026 |
| Verifica dal vivo di licenze e link | 15 dicembre 2026 (fuso Europe/Rome) |
| Autore | photo-researcher — ricerca fotografica del progetto Ferrara Study Map |
| Ambito | 18 sedi studio e 5 punti di interesse del dataset |
| Fonte unica ammessa | Wikimedia Commons |
| Esito | 14 record, 13 foto pubblicate, 1 non pubblicata, 9 richieste senza foto |

Questo documento è la traccia tecnica della ricerca: che cosa è stato cercato, che cosa è stato trovato,
con quale licenza, con quanta certezza sul soggetto e che cosa resta scoperto. Non è la pagina dei crediti
mostrata all'utente (quella è `docs/IMAGE_CREDITS.md`) e non modifica il dataset: i record stanno in
`research/photos/PHOTOS.json`, gli originali in `research/photos/raw/`, le immagini pubblicate in `public/photos/`.

## 0. Limite dichiarato: nessuna verifica visiva

Non ho potuto guardare le immagini: l'ambiente in cui ho lavorato non accetta input di immagini. Tutto quello
che queste note dicono su «che cosa mostra una foto» deriva da fonti testuali, mai dall'osservazione diretta:

- titolo e descrizione del file su Commons, e relative categorie;
- coordinate del file, quando presenti;
- uso della foto in voci di Wikipedia o in Wikidata (una foto usata nella voce del palazzo è una prova
  indiretta forte che il palazzo sia quello);
- nome e indirizzo della sede ricavati dal portale Unife e dal dataset del progetto.

Di conseguenza il campo `confidence` di `PHOTOS.json` misura **la certezza dell'identificazione testuale del
soggetto**, non la corrispondenza visiva pixel per pixel. Le **licenze**, invece, sono verificate a macchina
(API Commons) e sono affidabili: vedi §4. Nessuna didascalia dell'app afferma che la foto mostri una sala
studio: le didascalie descrivono l'edificio o il complesso.

## 1. Esito in sintesi

Le richieste erano 23 (18 sedi studio + 5 punti di interesse). Il risultato:

- **14 record** in `PHOTOS.json`, uno per richiesta coperta;
- **13 foto pubblicate** nel dataset (10 sedi studio e 3 punti di interesse);
- **1 foto disponibile ma non pubblicata**: la Biblioteca Ariostea (§8), che non è una sede studio Unife;
- **9 richieste senza foto**: 8 sedi studio e il punto di interesse Lidl di via Oroboni (§9).

Il dataset ha 22 oggetti: 18 sedi e 4 punti di interesse sulla mappa (Duomo, Castello, Stazione, Lidl). Il
punto «Santa Maria della Consolazione» della ricerca corrisponde alla sede `complessi-santa-maria`, non a un
punto di interesse separato: per questo le 23 richieste diventano 22 oggetti di dataset.

Distribuzione delle licenze nei 14 record: **11 CC BY-SA 4.0, 1 CC BY-SA 3.0, 1 CC0, 1 pubblico dominio**.
Nelle 13 pubblicate la CC BY-SA 3.0 non compare: **11 CC BY-SA 4.0, 1 CC0, 1 pubblico dominio**.
Attribuzione obbligatoria per 12 file su 14 (tutte le CC BY e CC BY-SA); non obbligatoria per CC0 e pubblico
dominio, dove l'attribuzione è comunque mantenuta.

Confidenza dichiarata nei 14 record: **9 alta, 5 media, 0 bassa**; nelle 13 pubblicate: 8 alta, 5 media.

| Richiesta (venueSlug) | Sede o punto nel dataset | Pubblicata | Licenza | Confidenza |
| --- | --- | --- | --- | --- |
| biblioteca-architettura | Biblioteca di Architettura | sì | CC BY-SA 4.0 | alta |
| dipartimento-architettura | Dipartimento di Architettura | sì | CC BY-SA 4.0 | media |
| biblioteca-chimico-biologica | Biblioteca Chimico-Biologica S. Maria delle Grazie | sì | CC BY-SA 4.0 | alta |
| biblioteca-economia | Biblioteca di Economia | sì | CC BY-SA 4.0 | alta |
| dipartimento-economia | Dipartimento di Economia e Management | sì | CC BY-SA 4.0 | media |
| biblioteca-giurisprudenza | Biblioteca di Giurisprudenza | sì | CC BY-SA 4.0 | alta |
| dipartimento-giurisprudenza | Dipartimento di Giurisprudenza | sì | CC BY-SA 4.0 | media |
| biblioteca-lettere | Biblioteca di Lettere e Filosofia | sì | CC BY-SA 4.0 | media |
| santa-maria-consolazione | Complesso Santa Maria della Consolazione | sì | CC BY-SA 4.0 | alta |
| darsena-city | Darsena City | sì | Public domain | alta |
| duomo-ferrara | Duomo di Ferrara | sì | CC0 | alta |
| castello-estense | Castello Estense | sì | CC BY-SA 4.0 | alta |
| stazione-ferrara | Stazione ferroviaria di Ferrara | sì | CC BY-SA 4.0 | media |
| biblioteca-ariostea | — (fuori dataset) | no | CC BY-SA 3.0 | alta |

Le cinque a confidenza media sono tutte pubblicate: `dipartimento-architettura`, `dipartimento-economia`,
`dipartimento-giurisprudenza`, `biblioteca-lettere`, `stazione-ferrara`. Il motivo è in §6: la licenza è certa,
l'edificio è certamente quello indicato, ma la foto ritrae il palazzo o l'edificio, non la sede specifica
(biblioteca, dipartimento, sala) e questo non è verificabile senza vedere l'immagine.

## 2. Metodo di ricerca

La ricerca è stata fatta in modo ripetibile, con gli strumenti pubblici di Commons e di Wikidata; non ci sono
scelte «a occhio» non tracciabili. I passaggi:

1. **Elenco delle richieste** dal dataset del progetto (18 sedi Unife + 5 punti di interesse), con nome,
   indirizzo civico e coordinate quando disponibili.
2. **Ricerca su Commons** in namespace File per nome della sede, nome del palazzo e indirizzo
   (`action=query&list=search` e `generator=search`).
3. **Sitelink Wikidata**: dalla voce della sede o del palazzo alle immagini usate nella voce, poi verifica del
   file su Commons. È la via che ha dato i risultati migliori per i palazzi storici.
4. **Ricerca geografica** (`list=geosearch`) nel raggio di 100–250 m intorno alle coordinate della sede.
5. **Ricerca nel testo** (`insource:`) per file che citano la sede o l'indirizzo.
6. **Verifica puntuale** con `prop=imageinfo&iiprop=url|size|mime|extmetadata|user|timestamp`: licenza,
   autore, dimensioni, tipo MIME, data di upload.
7. **Cache su disco e rispetto dei limiti**: le risposte dell'API sono salvate in `research/photos/_work/_cache/`;
   in caso di HTTP 429 la richiesta viene ritentata con attesa esponenziale e `maxlag`.
8. **Download controllato**: per alcuni file la miniatura da 1600 px non è servita da Commons (la classe
   `/1600px-` risponde 400), quindi si scarica la classe da 1920 px e si ridimensiona localmente a 1600 px di
   lato lungo; l'originale non viene mai pubblicato.
9. **Controllo sulle fonti istituzionali Unife** (pagine delle biblioteche e dei dipartimenti) per confermare
   nome, indirizzo e coordinate della sede; dove il sito attuale risponde 404 si è usata l'archiviazione
   Wayback del 2017.
10. **Upload istituzionali**: il Sistema Bibliotecario dell'Università di Ferrara ha caricato su Commons, con
    il progetto GLAM/NILDE, le fotografie delle biblioteche (2019 e 2022) con licenza CC BY-SA 4.0. È la fonte
    principale delle cinque foto delle biblioteche e la ragione per cui sono a confidenza alta: la descrizione
    del file nomina la biblioteca, non solo il palazzo.

Gli script e gli output intermedi stanno in `research/photos/_work/` (`verify_licenses.py`,
`verify_2026-12-15.json`, `_crosscheck.json`, `_authors.py`, `_dataset.py`, `_checklinks.py`, `_missing.py`,
`_tables.py`). Le chiamate API sono state fatte con user agent dichiarato
`FerraraStudyMapPhotoResearch/1.0`.

## 3. Licenze ammesse e scartate

| Licenza | Ammessa | Note |
| --- | --- | --- |
| Pubblico dominio | sì | Nessun obbligo; attribuzione mantenuta per correttezza |
| CC0 | sì | Nessun obbligo; attribuzione mantenuta per correttezza |
| CC BY 2.0 / 3.0 / 4.0 | sì | Attribuzione obbligatoria |
| CC BY-SA 2.0 / 3.0 / 4.0 | sì | Attribuzione e stessa licenza sulle opere derivate |
| CC BY-SA 2.1 / 2.5, CC BY 1.0 | no | Fuori dall'elenco chiuso del progetto (coerente con data/sources.json) |
| CC BY-NC*, CC BY-ND*, CC BY-NC-SA*, CC BY-NC-ND* | no | Incompatibili con un progetto pubblico |
| Fair use, diritti riservati, permesso generico senza licenza | no | Nessuna base di riuso verificabile |

L'elenco è volutamente chiuso: le licenze Creative Commons con suffisso `.5` (2.5) sono libere, ma restano
fuori dalla policy del progetto perché non compaiono tra le licenze dichiarate in `data/sources.json`. Un paio
di candidati migliori sono stati scartati proprio per questo (§10). Nessuna foto pubblicata usa una licenza
«non commerciale» o «solo uso didattico».

## 4. Verifica dal vivo del 15 dicembre 2026

Tutti e 14 i file dei record sono stati ricontrollati il 15 dicembre 2026 interrogando l'API di Commons e
aprendo la pagina del file. Per ogni file sono stati confrontati: licenza restituita (`LicenseShortName`),
URL di licenza, obbligo di attribuzione (`AttributionRequired`), restrizioni (`Restrictions`, vuote per tutti),
autore (`Artist`) e testo d'uso (`UsageTerms`). **Esito: nessuna divergenza rispetto a `PHOTOS.json`; tutte e
14 le pagine dei file rispondono HTTP 200.**

La verifica riguarda la licenza e la raggiungibilità del file: non riguarda l'identificazione del soggetto,
che resta quella dichiarata in §5–§6.

| File Commons | Licenza | Attribuzione richiesta | Data del file | Pagina |
| --- | --- | --- | --- | --- |
| [File:Biblioteca di Architettura dell'università di Ferrara.jpg](<https://commons.wikimedia.org/wiki/File:Biblioteca_di_Architettura_dell'università_di_Ferrara.jpg>) | CC BY-SA 4.0 | sì | 2022-06-29 | [pagina 200 OK](<https://commons.wikimedia.org/wiki/File:Biblioteca_di_Architettura_dell'università_di_Ferrara.jpg>) |
| [File:Palazzo Tassoni Estense (1482) - Ferrara.jpg](<https://commons.wikimedia.org/wiki/File:Palazzo_Tassoni_Estense_(1482)_-_Ferrara.jpg>) | CC BY-SA 4.0 | sì | 2022-06-29 | [pagina 200 OK](<https://commons.wikimedia.org/wiki/File:Palazzo_Tassoni_Estense_(1482)_-_Ferrara.jpg>) |
| [File:Chiesa di S Maria delle Grazie (1501).jpg](<https://commons.wikimedia.org/wiki/File:Chiesa_di_S_Maria_delle_Grazie_(1501).jpg>) | CC BY-SA 4.0 | sì | 2022-06-29 | [pagina 200 OK](<https://commons.wikimedia.org/wiki/File:Chiesa_di_S_Maria_delle_Grazie_(1501).jpg>) |
| [File:Facciata, Palazzo Bevilacqua Costabili.jpg](<https://commons.wikimedia.org/wiki/File:Facciata,_Palazzo_Bevilacqua_Costabili.jpg>) | CC BY-SA 4.0 | sì | 2022-06-29 | [pagina 200 OK](<https://commons.wikimedia.org/wiki/File:Facciata,_Palazzo_Bevilacqua_Costabili.jpg>) |
| [File:Palazzo Bevilacqua Costabili (Ferrara).JPG](<https://commons.wikimedia.org/wiki/File:Palazzo_Bevilacqua_Costabili_(Ferrara).JPG>) | CC BY-SA 4.0 | sì | 2015-11-29 | [pagina 200 OK](<https://commons.wikimedia.org/wiki/File:Palazzo_Bevilacqua_Costabili_(Ferrara).JPG>) |
| [File:Palazzo Trotti-Mosti (1493) - Ferrara.jpg](<https://commons.wikimedia.org/wiki/File:Palazzo_Trotti-Mosti_(1493)_-_Ferrara.jpg>) | CC BY-SA 4.0 | sì | 2022-06-29 | [pagina 200 OK](<https://commons.wikimedia.org/wiki/File:Palazzo_Trotti-Mosti_(1493)_-_Ferrara.jpg>) |
| [File:01 Palazzo Trotti Mosti.jpg](<https://commons.wikimedia.org/wiki/File:01_Palazzo_Trotti_Mosti.jpg>) | CC BY-SA 4.0 | sì | 2021-03-02 | [pagina 200 OK](<https://commons.wikimedia.org/wiki/File:01_Palazzo_Trotti_Mosti.jpg>) |
| [File:01 Palazzo Tassoni Mirogli.jpg](<https://commons.wikimedia.org/wiki/File:01_Palazzo_Tassoni_Mirogli.jpg>) | CC BY-SA 4.0 | sì | 2020-06-23 | [pagina 200 OK](<https://commons.wikimedia.org/wiki/File:01_Palazzo_Tassoni_Mirogli.jpg>) |
| [File:Facciata, Chiesa Santa Maria della Consolazione, Ferrara.jpg](<https://commons.wikimedia.org/wiki/File:Facciata,_Chiesa_Santa_Maria_della_Consolazione,_Ferrara.jpg>) | CC BY-SA 4.0 | sì | 2024-04-26 | [pagina 200 OK](<https://commons.wikimedia.org/wiki/File:Facciata,_Chiesa_Santa_Maria_della_Consolazione,_Ferrara.jpg>) |
| [File:Darsena City.JPG](<https://commons.wikimedia.org/wiki/File:Darsena_City.JPG>) | Public domain | no | 2010-11-14 | [pagina 200 OK](<https://commons.wikimedia.org/wiki/File:Darsena_City.JPG>) |
| [File:Cattedrale di San Giorgio a Ferrara.jpg](<https://commons.wikimedia.org/wiki/File:Cattedrale_di_San_Giorgio_a_Ferrara.jpg>) | CC0 | no | 2010-09-06 | [pagina 200 OK](<https://commons.wikimedia.org/wiki/File:Cattedrale_di_San_Giorgio_a_Ferrara.jpg>) |
| [File:A Ferrara il Castello Estense.jpg](<https://commons.wikimedia.org/wiki/File:A_Ferrara_il_Castello_Estense.jpg>) | CC BY-SA 4.0 | sì | 2019-09-08 | [pagina 200 OK](<https://commons.wikimedia.org/wiki/File:A_Ferrara_il_Castello_Estense.jpg>) |
| [File:Ferrara, stazione.jpg](<https://commons.wikimedia.org/wiki/File:Ferrara,_stazione.jpg>) | CC BY-SA 4.0 | sì | 2016-11-01 | [pagina 200 OK](<https://commons.wikimedia.org/wiki/File:Ferrara,_stazione.jpg>) |
| [File:Facciata Palazzo Paradiso 1.JPG](<https://commons.wikimedia.org/wiki/File:Facciata_Palazzo_Paradiso_1.JPG>) | CC BY-SA 3.0 | sì | 2014-09-28 | [pagina 200 OK](<https://commons.wikimedia.org/wiki/File:Facciata_Palazzo_Paradiso_1.JPG>) |

Chiamata API usata per ogni file (esempio con il primo record):

```
https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2
  &titles=File%3ABiblioteca+di+Architettura+dell%27universit%C3%A0+di+Ferrara.jpg
  &prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata%7Cuser%7Ctimestamp
```

Le risposte complete sono in `research/photos/_work/verify_2026-12-15.json` (un record per file, con gli
stessi campi di `PHOTOS.json` più `licenseInFile`, `usageTerms`, `restrictions`, `uploader` e descrizione).
Per i sette file indicati nella richiesta di chiusura — `duomo-ferrara`, `castello-estense`,
`stazione-ferrara` e i cinque a confidenza media — gli URL interrogati sono questi:

```
https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&titles=File%3ACattedrale+di+San+Giorgio+a+Ferrara.jpg&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata%7Cuser%7Ctimestamp
https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&titles=File%3AA+Ferrara+il+Castello+Estense.jpg&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata%7Cuser%7Ctimestamp
https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&titles=File%3AFerrara%2C+stazione.jpg&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata%7Cuser%7Ctimestamp
https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&titles=File%3APalazzo+Tassoni+Estense+%281482%29+-+Ferrara.jpg&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata%7Cuser%7Ctimestamp
https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&titles=File%3APalazzo+Bevilacqua+Costabili+%28Ferrara%29.JPG&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata%7Cuser%7Ctimestamp
https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&titles=File%3A01+Palazzo+Trotti+Mosti.jpg&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata%7Cuser%7Ctimestamp
https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&titles=File%3A01+Palazzo+Tassoni+Mirogli.jpg&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata%7Cuser%7Ctimestamp
```

Nota di forma: `PHOTOS.json` registra un URL di licenza leggibile da una persona (per CC0 il *deed*, per il
pubblico dominio la pagina delle etichette di copyright), mentre l'API restituisce l'URL canonico del file
(`licenseInFile`). La differenza è di forma, non di sostanza: la licenza restituita coincide in tutti e 14 i
casi con quella registrata.

## 5. Controprova indipendente: categorie Commons e uso sulle wiki

Per ogni file ho registrato le categorie Commons e le voci di Wikipedia/Wikidata che lo incorporano
(`research/photos/_crosscheck.json`). Non è una prova visiva, ma è una controprova testuale indipendente:
una foto usata nella voce «Palazzo Trotti Mosti» è con ogni probabilità il Palazzo Trotti Mosti.

| Record | Categorie Commons pertinenti | Uso su Wikipedia/Wikidata |
| --- | --- | --- |
| biblioteca-architettura | Libraries in Ferrara, Media from NILDE, Palazzo Tassoni (Ferrara) - Interior, People in Ferrara, People in libraries in Ferrara | en.wikipedia «User:Emijrp/List of archives»; Wikidata Q112582036 |
| dipartimento-architettura | Libraries in Ferrara, Media from NILDE, Palazzo Tassoni (Ferrara) | no.wikipedia «Universitetet i Ferrara»; Wikidata Q112582036 |
| biblioteca-chimico-biologica | Media from NILDE, Santa Maria delle Grazie (Ferrara), University of Ferrara | nessun uso inline |
| biblioteca-economia | Bicycles in Ferrara, Media from NILDE, Palazzo Bevilacqua Costabili (Ferrara), University of Ferrara | no.wikipedia «Universitetet i Ferrara»; Wikidata Q112596433 |
| dipartimento-economia | Palazzo Bevilacqua Costabili (Ferrara) | it.wikipedia «Ferrara» |
| biblioteca-giurisprudenza | Media from NILDE, Palazzo Trotti Mosti | it.wikipedia «Progetto:Wiki Loves Monuments 2022/Monumenti/Emilia-Romagna/Provincia di Ferrara»; Wikidata Q112596223; Wikidata Q54313502 |
| dipartimento-giurisprudenza | November 2018 in Ferrara, Palaces in Italy photographed in 2018, Palazzo Trotti Mosti, Tancredi Mosti Trotti Estense | it.wikipedia «Palazzo Trotti Mosti»; it.wikipedia «Tancredi Mosti Trotti Estense»; de.wikipedia «Corso Ercole I d’Este» |
| biblioteca-lettere | Palazzo Tassoni Mirogli (Ferrara), Via Savonarola (Ferrara) | it.wikipedia «Palazzo Tassoni Mirogli»; it.wikipedia «Progetto:Wiki Loves Monuments 2022/Monumenti/Emilia-Romagna/Provincia di Ferrara»; de.wikipedia «Palazzo Tassoni Mirogli» (totale 4 usi) |
| santa-maria-consolazione | Photographs of Ferrara by User:Nicola Quirico, Santa Maria della Consolazione (Ferrara) | it.wikipedia «Chiesa di Santa Maria della Consolazione (Ferrara)»; it.wikipedia «Via Mortara»; Wikidata Q3673828 |
| darsena-city | Darsena City (Ferrara) | nessun uso inline |
| duomo-ferrara | Cathedral (Ferrara) - Facade | it.wikipedia «Cattedrale di San Giorgio (Ferrara)»; it.wikipedia «Cattedrali in Italia»; it.wikipedia «Emilia-Romagna» (totale 22 usi) |
| castello-estense | Castello Estense (Ferrara) | fr.wikipedia «Ferrare»; el.wikipedia «Φερράρα» |
| stazione-ferrara | Ferrara train station - New station building | nessun uso inline |
| biblioteca-ariostea | Palazzo Paradiso (Ferrara) | it.wikipedia «Progetto:Wiki Loves Monuments 2021/Monumenti/Emilia-Romagna/Provincia di Ferrara»; it.wikipedia «Progetto:Wiki Loves Monuments 2022/Monumenti/Emilia-Romagna/Provincia di Ferrara»; es.wikipedia «Palacio Paradiso» (totale 4 usi) |

Lettura dei casi in cui l'uso sulle wiki manca: `castello-estense`, `stazione-ferrara` e `darsena-city`
non compaiono in voci enciclopediche pertinenti. Il Castello ha solo un uso come immagine generica su
el.wikipedia e fr.wiktionary; per la stazione e per la Darsena non risulta alcun uso inline. Per queste tre la
prova è la coppia categoria + descrizione del file: «Castello Estense (Ferrara)»,
«Ferrara train station - New station building», «Darsena City (Ferrara)». Il Duomo, al contrario, è usato in
22 pagine, comprese le voci italiana e spagnola sulla cattedrale: è il record più solido del gruppo.

## 6. Che cosa è certo e perché cinque record restano a confidenza media

I nove record a confidenza alta hanno tutti una descrizione del file che nomina la sede o l'edificio *e* una
categoria Commons specifica. Gli otto pubblicati: `biblioteca-architettura`, `biblioteca-chimico-biologica`,
`biblioteca-economia`, `biblioteca-giurisprudenza`, `complessi-santa-maria`, `darsena-city`, `duomo-ferrara`,
`castello-estense`.

I cinque a confidenza media hanno in comune lo stesso difetto: il file identifica il **palazzo o l'edificio**,
non la **sede** che vi è ospitata. La licenza è verificata, la pagina è viva, il palazzo è quello giusto; manca
la conferma che la foto mostri proprio la biblioteca, il dipartimento o la sala. Senza vedere l'immagine non
posso andare oltre.

| Record | Che cosa dice il file | Che cosa manca |
| --- | --- | --- |
| dipartimento-architettura | `Palazzo Tassoni Estense (1482) - Ferrara`, autore Sistema Bibliotecario Unife, categorie Palazzo Tassoni (Ferrara); usato su no.wikipedia «Universitetet i Ferrara» e su Wikidata Q112582036 | La foto ritrae Palazzo Tassoni Estense, che ospita sia il Dipartimento sia la Biblioteca di Architettura: non è verificabile quale parte dell'edificio sia inquadrata |
| dipartimento-economia | `Palazzo Bevilacqua Costabili (Ferrara).JPG`, autore Threecharlie, categoria Palazzo Bevilacqua Costabili; usato su it.wikipedia «Ferrara» | La foto mostra la facciata del palazzo, condiviso con la Biblioteca di Economia: è una foto di edificio, non del dipartimento |
| dipartimento-giurisprudenza | `01 Palazzo Trotti Mosti.jpg`, autore Lungoleno, categorie Palazzo Trotti Mosti e Tancredi Mosti Trotti Estense; usato su it.wikipedia «Palazzo Trotti Mosti» e de.wikipedia «Corso Ercole I d'Este» | Edificio certo; resta aperta la questione del civico (37 per la biblioteca, 44 per il dipartimento nel dataset), non verificabile dal file |
| biblioteca-lettere | `01 Palazzo Tassoni Mirogli.jpg`, autore Lungoleno, categorie Palazzo Tassoni Mirogli (Ferrara) e Via Savonarola (Ferrara); usato su it.wikipedia e de.wikipedia «Palazzo Tassoni Mirogli» e su Wikidata Q96602645 | La biblioteca è dentro il palazzo in via Savonarola 27; la foto mostra la facciata, non gli spazi della biblioteca |
| stazione-ferrara | `Ferrara, stazione.jpg`, autore Palickap, categoria «Ferrara train station - New station building»; nessun uso inline | La categoria indica il fabbricato nuovo (2016): se la scheda intende il fabbricato storico ottocentesco, la foto è da sostituire |

In nessun caso la confidenza media dipende dalla licenza, che è certa per tutti e cinque (vedi §4).

## 7. Immagini prodotte: originali, WebP e didascalie

**Originali di lavoro** — `research/photos/raw/`: 14 file JPEG, 6.405.565 byte (6,2 MiB), lato lungo massimo
1600 px. Non vengono pubblicati: servono solo a rigenerare le WebP senza riscaricare da Commons.

**Immagini pubblicate** — `public/photos/`: 26 file WebP, 2.471.504 byte (2,36 MiB), due misure per foto:
`-1200.webp` per la scheda e `-640.webp` per elenco, mappa e popup. La conversione è in
`scripts/build_photos.py`: ridimensionamento LANCZOS, WebP con `quality=78` e `method=6`, proporzioni
mantenute (`WIDTHS = (1200, 640)`).

**Nomi dei file e slug.** Per tre sedi il nome dell'immagine non coincide con lo slug del record, perché il
dataset usa un id diverso da quello della ricerca. La corrispondenza è nella tabella `ALIASES` dello script:

| Slug in PHOTOS.json | File pubblicato |
| --- | --- |
| santa-maria-consolazione | complessi-santa-maria-1200.webp / -640.webp |
| duomo-ferrara | duomo-1200.webp / -640.webp |
| stazione-ferrara | stazione-1200.webp / -640.webp |

Per tutte le altre il nome del file è lo slug del record. Nel dataset il campo `photo` espone `src` e `thumb`
(i due percorsi WebP), `width`, `height`, `author`, `license`, `licenseUrl`, `sourceUrl`, `title`, `caption`,
`credit` e `changes`. `changes` è identico in tutte le foto: «Ridimensionata e convertita in WebP per il web».

**Didascalie.** Le didascalie mostrate nell'app non sono le descrizioni Commons: sono scritte in
`CAPTIONS` dentro `scripts/build_photos.py` (13 voci) e descrivono l'edificio o il complesso, senza far
credere che sia la sala studio. `PHOTOS.json` conserva una `descriptionIt` più lunga, di ricerca, che non
finisce nell'interfaccia. Se si aggiunge una foto e manca la didascalia, lo script si ferma con
`raise SystemExit` invece di pubblicare una foto senza testo; se lo slug non ha una sede nel dataset, scrive
`SCARTATA <slug>: nessuna sede con id <id>`; se manca del tutto, `MANCANTE <slug>`.

**Dimensioni nel dataset.** `PHOTOS.json` registra le dimensioni dell'originale Commons (per il Castello
Estense 9703×7877), gli originali di lavoro sono a 1600 px di lato lungo, il dataset espone `width` 1600 per
tutte le foto e il file servito è largo 1200 px. È un'incongruenza nota e innocua per il layout, perché le
proporzioni coincidono; l'ho documentata invece di «aggiustarla» modificando il dataset, che non è di mia
competenza.

**Cache.** Le WebP non sono precaricate dal service worker (`globPatterns` copre js, css, html, svg, png e
webmanifest; `photos/**` è escluso). Vengono messe in cache alla prima visualizzazione con la strategia
`fsm-photos`: CacheFirst, massimo 40 voci, 30 giorni. Per questo, sostituendo una foto, può essere necessario
invalidare la cache.

## 8. La foto disponibile ma non pubblicata: Biblioteca Ariostea

Il quattordicesimo record è `biblioteca-ariostea`: `File:Facciata Palazzo Paradiso 1.JPG` di Tommaso Trombetta,
CC BY-SA 3.0, 1947×3001, upload del 28 settembre 2014, usato su es.wikipedia «Palacio Paradiso» e su Wikidata
Q25052958. La licenza è ammessa (CC BY-SA 3.0) e la pagina risponde 200: la foto **non** è stata esclusa per
licenza.

È stata esclusa perché la Biblioteca comunale Ariostea, ospitata in Palazzo Paradiso, **non è una sede studio
Unife e non compare tra le 18 sedi del dataset**. Lo script lo segnala esattamente così:

```
SCARTATA biblioteca-ariostea: nessuna sede con id biblioteca-ariostea
```

A questo si aggiungono due motivi di qualità: la foto è verticale e mostra la facciata del palazzo, non gli
spazi di studio, e userebbe una licenza (3.0) diversa da tutte le altre pubblicate (4.0), con l'obbligo di
attribuzione e share-alike da gestire a parte. Il file resta in `research/photos/raw/biblioteca-ariostea.jpg` e
non viene convertito in WebP: non è nel dataset e non è servito dall'app.

Per pubblicarla servirebbe aggiungere la sede al dataset (fuori dal mio perimetro), una didascalia dedicata e
l'aggiornamento della pagina dei crediti. Resta la candidata naturale se il progetto deciderà di coprire anche
le biblioteche comunali.

## 9. Richieste rimaste senza foto (9)

Nessuna foto verificata per 8 sedi e per il punto di interesse Lidl di via Oroboni. Il motivo indicato è quello
che risulta dalla ricerca — che cosa esiste su Commons e che cosa manca — non una dichiarazione dell'ufficio.

| Id | Sede o punto | Indirizzo | Perché manca |
| --- | --- | --- | --- |
| biblioteca-matematica | Biblioteca di Matematica e Informatica | Via Niccolò Machiavelli, 30 (piano ammezzato) — 44121 Ferrara | Edificio di via Machiavelli 30 condiviso da più strutture; nessun file della biblioteca, e la facciata del palazzo non identificherebbe la sede |
| biblioteca-scientifico-tecnologica | Biblioteca Scientifico-Tecnologica | Via Giuseppe Saragat, 1 — 44122 Ferrara | Polo di via Saragat: ricerca geografica a 250 m senza file utilizzabili |
| dipartimento-matematica | Dipartimento di Matematica e Informatica | Via Niccolò Machiavelli, 30 — 44121 Ferrara | Stesso edificio di via Machiavelli 30 della biblioteca: nessuna foto che distingua il dipartimento |
| dipartimento-studi-umanistici | Dipartimento di Studi Umanistici | Via delle Scienze, 41b — 44121 Ferrara | Edificio moderno di via delle Scienze 41b: nessun file su Commons |
| polo-chimico-biomedico | Polo Chimico Biomedico | Via Luigi Borsari, 46 — 44121 Ferrara | Edificio di via Borsari 46 usato da più strutture: nessun file che identifichi il polo |
| polo-adelardi | Polo degli Adelardi | Via degli Adelardi, 33 — 44121 Ferrara | Sede di via degli Adelardi 33: nessun file su Commons |
| polo-didattico-cona | Polo Didattico di Cona | Via Aldo Moro, 22, Cona — 44124 Ferrara | Circa 10 km dal centro, a Cona: nessuna copertura fotografica libera |
| polo-scientifico-tecnologico | Polo Scientifico-Tecnologico | Via Giuseppe Saragat, 1 — 44122 Ferrara | Polo di via Saragat: stessa zona della biblioteca, nessuna foto libera dell'edificio |
| lidl-oroboni | Lidl — Via Oroboni | Via Antonio Fortunato Oroboni, 3 — 44122 Ferrara | Punto commerciale di via Oroboni 3: nessuna foto libera del supermercato |

La scelta è stata «meglio nessuna foto che una foto sbagliata»: nelle schede senza foto l'interfaccia non
mostra segnaposto ingannevoli e la scheda funziona normalmente. Una foto mancante non è un dato mancante e
non viene segnalata come errore.

## 10. Candidati scartati

| Candidato | Motivo dello scarto |
| --- | --- |
| File di Palazzo Paradiso in via delle Scienze e di via Voltapaletto | Licenza restituita CC BY-SA 2.5: libera ma fuori dall'elenco chiuso del progetto (§3). Erano alternative migliori per la Biblioteca Ariostea |
| `biblioteca-ariostea` (record completo) | Sede fuori dal dataset: vedi §8 |
| Facciate generiche di palazzi condivisi | Scartate quando non identificano la sede specifica: attribuirle a una sola struttura sarebbe stato fuorviante |

Due palazzi ospitano sia una biblioteca sia un dipartimento, e per ciascuno ho usato **due foto diverse**
(Palazzo Bevilacqua Costabili per `biblioteca-economia` e `dipartimento-economia`; Palazzo Trotti Mosti per
`biblioteca-giurisprudenza` e `dipartimento-giurisprudenza`). È voluto: evita che due schede diverse mostrino
la stessa immagine, e le didascalie dichiarano che si tratta del palazzo.

## 11. Riproducibilità

- Record: `research/photos/PHOTOS.json` (14 voci, non modificato da questa ricerca).
- Originali: `research/photos/raw/` (14 JPEG).
- Pubblicate: `public/photos/` (26 WebP), rigenerabili con `npm run data:photos` →
  `python3 scripts/build_photos.py`, che legge `PHOTOS.json` e aggiorna il solo campo `photo` del dataset.
- Verifica licenze: `python3 research/photos/_work/verify_licenses.py` (risultato datato in
  `verify_2026-12-15.json`); controllo dei link con `_checklinks.py`.
- Controprova: `research/photos/_work/_crosscheck.json`, rigenerabile con le chiamate Commons documentate
  negli script.
- Data della verifica: 15 dicembre 2026; data della ricerca: 14 dicembre 2026. Fuso Europe/Rome.

Questa nota è la fonte delle informazioni tecniche riportate in `docs/IMAGE_CREDITS.md`, che è la pagina
pensata per chi usa l'app.

## 12. Questioni aperte

1. **Nove foto mancanti** (§9): le 8 sedi e il Lidl. La via più praticabile è ottenere dal Sistema
   Bibliotecario o dagli uffici Unife le foto delle sedi mancanti con la stessa licenza aperta delle altre
   (CC BY-SA 4.0), oppure organizzare una sessione fotografica con liberatoria.
2. **Palazzo Tassoni Estense doppio** (`dipartimento-architettura` e `biblioteca-architettura`): le due foto
   sono dello stesso edificio e non è verificabile senza guardarle se mostrano parti diverse. Da controllare
   a vista prima di considerarle distinte; se sono lo stesso scorcio, una delle due va sostituita.
3. **Civico di Palazzo Trotti Mosti**: il dataset indica corso Ercole I d'Este 37 per la biblioteca e 44 per il
   dipartimento. Il file non aiuta a sciogliere il dubbio: va verificato sulla segnaletica o sul portale Unife.
4. **Stazione**: la foto è del «New station building» (2016). Se la scheda intende il fabbricato storico, va
   sostituita; nel dubbio la didascalia resta generica («L'edificio della stazione ferroviaria di Ferrara»).
5. **Nessuna verifica visiva** (§0): le didascalie e le confidenze sono basate su metadati. Se in futuro si
   può guardare le immagini, le cinque a confidenza media sono le prime da ricontrollare.
6. **Biblioteca Ariostea** (§8): decidere se aggiungerla come sede o punto di interesse del progetto; la foto
   esiste già, con licenza ammessa.
7. **Dimensioni nel dataset** (§7): `width` 1600 contro i 1200 px serviti. Da allineare quando si toccherà lo
   script, se serve precisione nei metadati.
8. **Lidl di via Oroboni**: punto di riferimento del prompt senza foto libera. Va bene così, ma se il progetto
   vuole una foto servirà una liberatoria del punto vendita.
9. **Riuso delle foto**: le CC BY-SA impongono che le WebP derivate restino con la stessa licenza e
   l'attribuzione. Se cambia la licenza del progetto o l'impaginazione dei crediti, va ricontrollato ogni
   record, non solo la pagina dei crediti. La foto della Biblioteca Ariostea (§8) è CC BY-SA **3.0**: se un
   giorno venisse pubblicata, l'opera derivata andrebbe distribuita con la 3.0, non con la 4.0 delle altre,
   e la pagina dei crediti dovrebbe dichiararlo a parte.
