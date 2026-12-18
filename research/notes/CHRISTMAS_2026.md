# Aperture straordinarie natalizie 2026-2027 — verifica della fonte

**Redatto da:** source-verifier (subagent di lead) — Ferrara Study Map
**Data della verifica:** 15 dicembre 2026
**Ambito:** avviso Unife «Aperture straordinarie - Festività natalizie» (news 1116), sue conseguenze sulle 18 sedi di `data/venues.json` e chiusura dichiarata dalle schede delle biblioteche.
**Metodo:** lettura del testo HTML delle pagine ufficiali (Python `urllib`, User-Agent dichiarato, pausa tra richieste). Nessuna immagine è stata letta: il modello non ha input visivo e `tesseract` non è installato. Le locandine restano «da verificare» come immagine, ma **non servono**: gli orari sono pubblicati in chiaro nel testo della pagina.

## 1. Fonti consultate

| # | Fonte | URL | Esito | Consultata |
| --- | --- | --- | --- | --- |
| 1 | Avviso «Aperture straordinarie - Festività natalizie» (news 1116) | https://biblioteche.unife.it/SebinaOpac/news/aperture-straordinarie-festivita-natalizie/1116?locale=it | 200, 128 766 byte | 15/12/2026 |
| 2 | Stessa news senza `?locale=it` | https://biblioteche.unife.it/SebinaOpac/news/aperture-straordinarie-festivita-natalizie/1116 | 200, 128 727 byte; testo identico alla riga 1 (differiscono solo tre valori `ifo` in JavaScript, token di sessione) | 15/12/2026 |
| 3 | Variante `CMSPageWidget` | https://biblioteche.unife.it/SebinaOpac/CMSPageWidget/news/aperture-straordinarie-festivita-natalizie/1116?locale=it | errore, 25 byte di risposta: **URL non valido** | 15/12/2026 |
| 4 | «Le sale studio di Unife» | https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio | 200, 169 082 byte; intestazione «ultimo aggiornamento: 15/12/2026» | 15/12/2026 |
| 5 | Scheda Biblioteca Chimico-Biologica (UFECB) | https://biblioteche.unife.it/SebinaOpac/library/BIBLIOTECA%20CHIMICO-BIOLOGICA%20S.M.%20DELLE%20GRAZIE/UFECB | 200, 151 067 byte | 15/12/2026 |
| 6 | Scheda Biblioteca di Giurisprudenza (UFESG) | https://biblioteche.unife.it/SebinaOpac/library/BIBLIOTECA%20DI%20GIURISPRUDENZA/UFESG | 200 | 15/12/2026 |
| 7 | Locandina PNG collegata alla news (immagine) | https://biblioteche.unife.it/SebinaOpac/fm/api.do?mode=readfile&path=/orari_sale_studio(1)(1).png&time=1796910174835 | 200, `image/png`, 56 028 byte; **non letta** (nessun OCR disponibile) | 15/12/2026 |

## 2. Che cosa dice l'avviso (testo letterale)

> **Aperture straordinarie - Festività natalizie**
> 24 dicembre 2026 - 5 gennaio 2027
> BIBLIOTECA CHIMICO-BIOLOGICA S.M. DELLE GRAZIE
> Apertura straordinaria delle sale studio della Biblioteca chimico-biologica S. Maria delle Grazie durante le festività natalizie
> Le sale studio al piano terra e ai piani superiori della biblioteca saranno aperte:
> - il 24, il 31 dicembre 2026 e il 5 gennaio 2027 dalle ore 9.00 alle ore 14.00,
> - dal 28 al 30 dicembre 2026 e il 4 gennaio 2027 dalle ore 9.00 alle ore 22.00
> La biblioteca riaprirà il 7 gennaio 2027 con il consuetto orario.

L'ultima riga è riportata così come pubblicata («consuetto» è un refuso della fonte: nel dataset la nota dice «consueto orario»).

**Dove sta il testo nell'HTML:** dentro `<div class="testo content-news-text">` come liste `<ul><li>`, in HTML statico reso dal server: si legge senza eseguire JavaScript e non è dentro una locandina. La news espone anche dati strutturati `schema.org/Event` con periodo 24/12/2026 – 05/01/2027, coerenti con il titolo.

Sintesi operativa: nei tre giorni 24/12, 31/12 e 5/1 la sala apre **9.00–14.00**; nei quattro giorni 28, 29, 30/12 e 4/1 apre **9.00–22.00**. Nei giorni 25–27/12, 1–3/1 e 6/1 non è annunciata alcuna apertura.

## 3. Confronto con il dataset (biblioteca-chimico-biologica)

| Giorno | Avviso 1116 | `data/venues.json` | Esito |
| --- | --- | --- | --- |
| 24/12/2026 | 9.00–14.00 | `specialOpenings` 09:00–14:00 | allineato |
| 28, 29, 30/12/2026 | 9.00–22.00 | `specialOpenings` 09:00–22:00 | allineato |
| 31/12/2026 | 9.00–14.00 | `specialOpenings` 09:00–14:00 | allineato |
| 4/1/2027 | 9.00–22.00 | `specialOpenings` 09:00–22:00 | allineato |
| 5/1/2027 | 9.00–14.00 | `specialOpenings` 09:00–14:00 | allineato |
| 25–27/12/2026, 1–3/1/2027, 6/1/2027 | nessuna apertura annunciata | chiusura «Festività natalizie» 24/12/2026 – 06/01/2027 | coerente |
| dal 7/1/2027 | «riaprirà il 7 gennaio 2027 con il consueto orario» | nota «riapertura 7 gennaio 2027» | coerente |

Orario ordinario della sala (scheda UFECB, testo letterale): «Orario accesso alle Sale di lettura interne 01/01/2026 - 23/12/2026 / lunedì 09:00 / 22:00 … sabato 09:00 / 19:00 / domenica chiuso». Nel dataset: lun–ven 09:00–22:00, sabato 09:00–19:00, domenica chiusa. **Allineato.**

Conclusione: per questa sede il dataset è **allineato 1:1 all'avviso** e non c'è nulla da correggere negli orari. L'etichetta «da verificare» che accompagna l'avviso in `data/sources.json` non è più giustificata.

## 4. Il conflitto con la chiusura dichiarata dalle schede

Testo letterale della scheda UFECB:

> Orario accesso alle Sale di lettura interne 01/01/2026 - 23/12/2026 …
> **Giorni di chiusura: Festività natalizie 24/12/2026 - 06/01/2027**

Testo letterale della scheda UFESG (Giurisprudenza):

> **Giorni di chiusura: Festività natalizie 2026 24/12/2026 - 06/01/2027**

Le due affermazioni («chiusa dal 24/12 al 6/1» e «aperta 9–14 il 24/12») si contraddicono solo se riferite allo stesso oggetto. La scheda UFECB distingue esplicitamente **«Orario prestito»** da **«Orario accesso alle Sale di lettura interne»**: la chiusura natalizia riguarda i servizi bibliotecari (prestito, consultazione, reference), mentre l'avviso riguarda l'apertura delle **sale studio**. Anche la riapertura «il 7 gennaio 2027» è coerente con una chiusura che termina il 6 gennaio: non c'è uno scarto di un giorno, ma due oggetti diversi.

**Conseguenza tecnica:** `src/lib/hours.ts` risolve la giornata con la precedenza «aperture straordinarie > chiusure > periodi > orario settimanale» (funzione `resolveDay`). L'app quindi mostra la sala aperta il 24/12, il 28–30/12, il 31/12, il 4/1 e il 5/1 anche dentro l'intervallo di chiusura. È la scelta corretta rispetto alle fonti, ma va resa esplicita all'utente (vedi R4).

## 5. Altre sedi con aperture straordinarie (pagina delle sale studio)

| Sede (riga della tabella) | Orario ordinario | Aperture straordinarie (testo letterale) | Chiusure (testo letterale) | Nel dataset |
| --- | --- | --- | --- | --- |
| Dipartimento di Giurisprudenza, Corso Ercole I d'Este 44 — 56 posti | «Dal lunedì al venerdì ore 8.30-22:00» | «Aperture straordinarie: 24, 31 dicembre 2026 e 5 gennaio 2027 dalle ore 8:30 alle 14. Dal 28 al 30 dicembre 2026 e il 4 gennaio 2027 dalle ore 8:30 alle 22.» | «Chiusure: dal 25 al 27 dicembre 2026, dall'1 al 3 e il 6 gennaio 2027.» | aperture identiche; **chiusure assenti** |
| Complesso Santa Maria della Consolazione, via Mortara 94 — 99 posti, tre piani | «Dal lunedì al venerdì ore 9:00-22:00 / sabato e domenica ore 9:00-19:00» | «Aperture straordinarie: 24, 31 dicembre 2026 e 5 gennaio 2027 dalle ore 9 alle 14. Dal 28 al 30 dicembre 2026 e dal 2 al 4 gennaio 2027 dalle ore 9 alle 22.» | «Chiusure: dal 25 al 27 dicembre 2026, 1 e 6 gennaio 2027.» | aperture identiche (incluse 2–4/1); **chiusure assenti** |

Nota: le aperture della riga del Dipartimento di Giurisprudenza sono **della sala del dipartimento** (civico 44), non della Biblioteca di Giurisprudenza (civico 37, scheda UFESG), che non annuncia aperture straordinarie natalizie. Il dataset ha già le aperture sul `dipartimento-giurisprudenza` e non sulla biblioteca: scelta corretta.

## 6. Tabella confermato / da verificare

| Affermazione | Stato | Evidenza |
| --- | --- | --- |
| Il 24, 31/12 e 5/1 la sala Chimico-Biologica apre 9–14 | **confermato** | testo dell'avviso 1116 (HTML statico) |
| Il 28–30/12 e il 4/1 la sala Chimico-Biologica apre 9–22 | **confermato** | testo dell'avviso 1116 |
| La biblioteca riapre il 7 gennaio 2027 | **confermato** | avviso 1116; coerente con scheda UFECB che chiude il 6/1 |
| La scheda UFECB dichiara chiusura 24/12/2026–06/01/2027 | **confermato** | testo scheda UFECB |
| La scheda UFESG dichiara chiusura 24/12/2026–06/01/2027 | **confermato** | testo scheda UFESG |
| Aperture Dipartimento Giurisprudenza 8:30–14 / 8:30–22 | **confermato** | riga 11 della pagina delle sale studio; già nel dataset |
| Chiusure Dipartimento Giurisprudenza 25–27/12, 1–3/1, 6/1 | **confermato dalla fonte, assente nel dataset** | riga 11 della pagina delle sale studio |
| Chiusure Santa Maria della Consolazione 25–27/12, 1 e 6/1 | **confermato dalla fonte, assente nel dataset** | riga 19 della pagina delle sale studio |
| Gli orari sono pubblicati solo in una locandina immagine | **smentito** | gli orari sono in `<div class="testo content-news-text">`, testo HTML leggibile senza OCR |
| La Biblioteca di Giurisprudenza ha aperture straordinarie natalizie | **non documentato** | la scheda UFESG non pubblica aperture; le 8:30 sono della sala del Dipartimento (civico 44) |
| Nei giorni 25–27/12, 1–3/1, 6/1 la sala Chimico è aperta | **non documentato** | nessun annuncio di apertura; la scheda dichiara chiusura |
| Esistono aperture oltre il 6/1/2027 | **non documentato** | nessuna fonte consultata le pubblica |

## 7. Raccomandazioni (per chi può modificare `data/`)

1. **R1 — Correggere `data/sources.json`**, voce institutional `unife-news-1116`: le note affermano «Gli orari puntuali sono pubblicati in una locandina immagine non leggibile senza OCR: le ore inserite nel dataset vanno considerate «da verificare»». È falso alla data 15/12/2026: gli orari sono nel testo. Proposta: «Orari pubblicati in chiaro nel testo dell'avviso (24 e 31/12/2026 e 5/1/2027: 9.00–14.00; 28–30/12/2026 e 4/1/2027: 9.00–22.00). La locandina PNG collegata non è stata letta (nessun OCR disponibile) e non è necessaria. Riapertura 7/1/2027.» Più `accessed: 2026-12-15`.
2. **R2 — Aggiungere le chiusure mancanti**, ricavate letteralmente dalla pagina delle sale studio: a `dipartimento-giurisprudenza` chiusure 25–27/12/2026, 1–3/1/2027 e 6/1/2027; a `complessi-santa-maria` chiusure 25–27/12/2026, 1/1/2027 e 6/1/2027. Senza queste voci il resolver mostra l'orario settimanale (sabato/domenica compresi) nei giorni in cui la fonte dichiara chiusura.
3. **R3 — Chiudere la divergenza** `natale-2026-27` in `data/sources.json`: non è un «conflitto aperto» ma due oggetti distinti (chiusura dei servizi vs aperture delle sale studio). Proposta di `decision`: «La chiusura dichiarata dalle schede riguarda i servizi bibliotecari; le aperture straordinarie riguardano le sale studio e hanno precedenza nel resolver. Nessuna delle due fonti è stata scartata.»
4. **R4 — Ridenominare la chiusura** di `biblioteca-chimico-biologica` in «Chiusura dei servizi bibliotecari (prestito e consultazione)» e aggiungere in `notes` che le sale studio restano aperte nelle date dell'avviso.
5. **R5 — Non toccare `biblioteca-giurisprudenza`**: non ha aperture straordinarie; le 8:30–14 sono della sala del dipartimento.
6. **R6 — Aggiornare la data della pagina primaria**: la pagina delle sale studio dichiara «ultimo aggiornamento: 15/12/2026», mentre `meta.primarySources` e `docs/DATA_SOURCES.md` riportano «aggiornata al 10/12/2026». Va allineata alla data letta.
7. **R7 — L'URL della pagina primaria va corretto**: `https://biblioteche.unife.it/SebinaOpac/CMSPageWidget/SALE-STUDIO?locale=it` risponde con 25 byte di errore; l'URL valido è `https://biblioteche.unife.it/SebinaOpac/article/le-sale-studio-di-unife/sale-studio`.

## 8. Come ripetere la verifica

```
python3 - <<'PY'
import urllib.request
u='https://biblioteche.unife.it/SebinaOpac/news/aperture-straordinarie-festivita-natalizie/1116?locale=it'
req=urllib.request.Request(u, headers={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) FerraraStudyMap/1.0 (research)'})
html=urllib.request.urlopen(req, timeout=45).read().decode('utf-8','replace')
print(html[html.find('content-news-text'):html.find('content-news-text')+1200])
PY
```

`?locale=it` non è necessario: la pagina è identica senza parametro. Se compare una locandina al posto del testo, la fonte è cambiata e questo documento va riaperto.