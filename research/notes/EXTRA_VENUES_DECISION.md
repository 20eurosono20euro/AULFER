# Biblioteche comunali: entrano nel dataset «altri spazi»? — decisione

**Redatto da:** source-verifier (subagent di lead) — Ferrara Study Map
**Data della verifica:** 15 dicembre 2026
**Domanda:** le 6 sedi comunali censite in `research/geo/EXTRA_VENUES.json` devono entrare in `data/venues.json` (che resta a 18 sedi)? Ha senso una categoria «altri spazi»?

**Risposta breve:** no, non in questo dataset. Le 6 sedi non sono sale studio, non pubblicano posti, non dichiarano le regole d'uso e cambiano orario spesso: inserirle nelle 18 romperebbe l'unica metrica confrontabile (posti) e il patto «fonte unica per gli orari». Una categoria «altri spazi» è difendibile solo come **livello separato**, con schema ridotto e senza conteggio posti. Dettagli e condizioni ai punti 3 e 4.

## 1. Che cosa è stato verificato e come

- Fonti: pagine ufficiali `archibiblio.comune.ferrara.it` (il vecchio dominio `archibiblio.comune.fe.it` non risponde più; recupero via Wayback solo per confronto), avviso comunale «Variazioni di orario per le festività natalizie 2026-2027», schede di `research/geo/EXTRA_VENUES.json`.
- Metodo: lettura del testo HTML delle pagine ufficiali con Python `urllib` e User-Agent dichiarato, alla data 14-15/12/2026. Nessuna immagine letta (il modello non ha input visivo); nessun dato dedotto da mappe commerciali.
- Limite dichiarato: le coordinate sono Nominatim/OSM a livello di edificio o di via; per Dino Tebaldi solo la via (confidenza `bassa`).

## 2. Tabella di valutazione

| Sede | Indirizzo | Orario pubblicato | Pagina / aggiornamento | Coordinate | Decisione | Motivo |
| --- | --- | --- | --- | --- | --- | --- |
| Biblioteca Ariostea | Via delle Scienze 17, 44121 | lun–ven 9.00–19.00; sab 9.00–13.00 | `/368/informazioni-e-orari`, agg. 12-06-2024 | 44.8326967, 11.6217020 (`alta`) | **non entra** | È la biblioteca civica, non una sala studio: nessuna dicitura «sala studio»; dispone di Sala Multimediale (8 postazioni Internet, 10 Wi-Fi) ma non è uno spazio di studio dichiarato. La pagina orari è la più vecchia del sito (2024). |
| Biblioteca Casa Niccolini | Via Romiti 13, 44121 | mar–mer 9.00–13.00 e 15.00–19.00; gio 15.00–19.00; ven–sab 9.00–13.00; lun chiuso | `/2128/informazioni-e-orari`, agg. 11-12-2026 | 44.8319087, 11.6213756 (`alta`) | **non entra** | Biblioteca per ragazzi: idoneità allo studio individuale non dichiarata; unica sede comunale con accessibilità per disabili dichiarata; «Scuole e gruppi organizzati saranno accolti su appuntamento». |
| Biblioteca Giorgio Bassani | via Giovanni Grosoli 42 (Barco), 44122 | mar–gio 9.00–13.00 e 15.00–18.30; ven–sab 9.00–13.00; lun chiuso | `/463/informazioni-e-orari`, agg. 15-10-2026 | 44.8639657, 11.6046385 (`alta`) | **non entra** | Periferia (Barco), lontana dalle 18 sedi; CAP divergente (44122 sito / 44123 OSM); nessuna dichiarazione di spazio studio. |
| Biblioteca «Aldo Luppi» (Porotto) | via Arginone 320, 44124 | mar 9.00–12.30; mer–gio 9.00–12.30 e 15.00–19.00; ven 15.00–19.00; sab 9.00–12.30 | scheda `/302` agg. 16-10-2026; la pagina «informazioni e orari» `/1242` è **vuota** | 44.8499834, 11.5530271 (`alta`) | **non entra** | Periferia (Porotto); la pagina orari dedicata non pubblica orari (gli orari vengono dalla scheda). |
| Biblioteca Dino Tebaldi (San Giorgio) | via Ferrariola 18, 44124 | mar 15.00–18.30; mer 9.00–13.00; gio 9.00–13.00 e 15.00–18.30; ven–sab 9.00–13.00; lun chiuso | scheda `/303` e orari `/1232` | 44.8216357, 11.6285328 (`bassa`, solo via) | **non entra** | Il martedì mattina è riservato alle scolaresche su appuntamento, quindi non è apertura al pubblico; due numeri di telefono diversi sulle due pagine; coordinate non a livello di civico. |
| Biblioteca Gianni Rodari | viale Krasnodar 102, 44124 | lun chiuso; mar 9.00–12.30 e 15.00–19.00; mer e ven 9.00–12.30; gio 15.00–19.00; sab 9.00–12.30 e 15.00–18.00 | scheda `/301` e orari `/589` | 44.8251707, 11.6001871 (`media`/`alta`) | **non entra** | Ingresso ambiguo: la biblioteca è dentro il complesso della scuola media «Filippo De Pisis» (Viale Krasnodar); non è uno spazio studio autonomo. |

**Conteggio:** 0 sedi su 6 soddisfano i criteri per entrare nelle 18. **Posti:** pubblicati per 0 sedi su 6 (le 18 sedi Unife ne dichiarano 1.635). **Accessibilità disabili:** dichiarata per 1 sede su 6 (Casa Niccolini); per le altre 5 il campo è «non indicato», non «assente».

## 3. Perché una categoria «altri spazi» non va nelle 18

1. **Metrica unica.** Ogni scheda delle 18 dichiara i posti (totale 1.635); le comunali non li pubblicano. Aggiungerle renderebbe il totale una somma disomogenea.
2. **natura degli spazi.** La pagina delle sale studio Unife definisce «sala studio» uno spazio con orari dedicati e posti dichiarati; nessuna delle 6 pagine comunali usa questa denominazione. Sono biblioteche di pubblica lettura con sale di consultazione.
3. **Regole d'accesso ignote.** Per 5 sedi su 6 non è pubblicato se si possa studiare senza tessera o prestito: `access` diventerebbe «non indicato» per quasi tutte, quindi la categoria non risponderebbe alla domanda dell'utente («dove studio?»).
4. **Volatilità degli orari.** L'avviso comunale «Variazioni di orario per le festività natalizie 2026-2027» (`https://www.comune.ferrara.it/b/76192/servizio-biblioteche-e-archivi-variazioni-di-orario-per-le-festivit-na`, 09/12/2026, scadenza 06/01/2027) cambia l'orario di tutte e 6 le sedi per poche settimane: mantenerle aggiornate costa quanto le 18 sedi messe insieme.
5. **Coerenza della fonte.** Il dataset dichiara `meta.primarySources` come sole fonti; le comunali richiederebbero una quarta fonte istituzionale (Comune di Ferrara) e un secondo perimetro amministrativo.

## 4. Se si volesse comunque farlo: condizioni minime

Una categoria «altri spazi» separata (non dentro `venues[]`, oppure dentro `pois[]` con `category: "other-space"`) sarebbe accettabile solo con:

- campo `seatsTotal: null` e **nessun** inserimento nel totale posti;
- `access: "unknown"` finché la fonte non dichiara l'uso per lo studio individuale;
- orari con `sourceUrl` e `verifiedAt` per ogni sede, più una nota sulle variazioni natalizie;
- coordinate con precisione dichiarata (edificio/via) e, per Tebaldi, il flag «da verificare»;
- avvertenza in UI: «Biblioteche comunali: orari e servizi, non sale studio; posti non indicati».

Vantaggio: copre le 6 sedi comunali senza alterare le 18. Costo: una seconda fonte da mantenere e un rischio di confusione con le sale studio Unife. **Raccomandazione: rimandare**; se il prodotto vuole coprire anche le comunali, farlo in una release dedicata, non in questo dataset.

## 5. Divergenze e punti aperti registrati

| Tema | Valore A | Valore B | Trattamento |
| --- | --- | --- | --- |
| CAP Biblioteca Bassani | 44122 (sito comunale) | 44123 (OpenStreetMap) | Riportato il CAP del sito; divergenza annotata in `EXTRA_VENUES.json` e in `data/sources.json` (`cap-bassani`) |
| Telefono Dino Tebaldi | 0532 64215 (scheda) | 0532 418260 (pagina orari) | Riportati entrambi, non arbitrati |
| Telefono Giorgio Bassani | 0532 797414 (scheda) | 0532 418280 (pagina orari) | Riportati entrambi, non arbitrati |
| Indirizzo/sede Rodari | viale Krasnodar 102 | interno al complesso della scuola media «Filippo De Pisis» | Ingresso non univoco: coordinata a livello di edificio, nota nella scheda |
| Orari Luppi | scheda `/302` | pagina `/1242` vuota | Usata la scheda, con nota |
| Accessibilità | Casa Niccolini: dichiarata | altre 5: non indicata | «non indicato», mai «assente» |

## 6. Che cosa resta da verificare

- Posti a sedere: nessuna fonte comunale li pubblica → non inseribili senza rilievo sul campo.
- Accesso allo studio individuale: non dichiarato per 5 sedi su 6.
- Coordinate Dino Tebaldi: solo livello di via (confidenza `bassa`); da verificare sul campo.
- Agibilità dei locali e presenza di prese elettriche: nessuna fonte lo dichiara.
- Gli orari natalizi 2026-2027 delle 6 sedi sono pubblicati solo nell'avviso comunale (non nelle singole pagine): se si aggiornasse il dataset, andrebbero ripresi da lì, con la data di scadenza 06/01/2027.

## 7. Riferimenti

- `research/geo/EXTRA_VENUES.json` — dati completi delle 6 sedi (orari, contatti, servizi, coordinate, confidenza).
- `research/geo/SOURCES.md` — elenco delle pagine comunali consultate e relative date.
- Avviso comunale: https://www.comune.ferrara.it/b/76192/servizio-biblioteche-e-archivi-variazioni-di-orario-per-le-festivit-na
- Limite dichiarato nel dataset: «Le biblioteche comunali non sono sale studio: compaiono come «altri spazi» con orari e servizi, non nel conteggio dei posti» (`data/sources.json`, `limitations[6]`).
- Nota: `data/venues.json` contiene 18 sedi Unife e **nessuna** sede comunale; la formulazione del limite va quindi intesa come scelta di prodotto (le comunali restano fuori dal dataset), non come dato presente nel file.