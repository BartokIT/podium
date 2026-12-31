# Podium

Applicazione web per disporre gli orchestrali di un’orchestra di fiati o di una banda sul palco. Funziona nel browser, si installa come app su telefono e computer, lavora anche senza connessione, salva i progetti su Google Drive ed è disponibile in otto lingue.

[Read in English](README.md)

![Podium con un arco selezionato e le maniglie di modifica](docs/screenshot.jpg)

## Funzioni principali

- **Formazioni pronte e modificabili**: orchestra di fiati sinfonica, wind ensemble (modello Fennell), banda all’italiana con flicorni, banda giovanile, Harmoniemusik, ottoni e percussioni, brass band britannica, fanfara. Ogni preset salva la **tripletta completa formazione + disposizione + palco** e si può modificare, duplicare, creare da zero o eliminare direttamente dalla scheda.
- **Tipologie di disposizione e fotografie personalizzate** con descrizione e testi di riferimento, modificabili fascia per fascia o eliminabili direttamente. Spostando gli orchestrali sul palco si attiva automaticamente una **disposizione personalizzata** fotografata e salvabile insieme alla formazione per ripristinare le posizioni esatte.
- **Ingombri reali** di sedia, leggio e strumento, tutti regolabili. Gli orchestrali sono disegnati in modo pulito senza riquadri esterni, così i rettangoli sulla pianta rappresentano esclusivamente le pedane.
- **Musicista, leggio, strumento e pedane modulari**: uno strumento ingombrante (timpani, xilofono…) può restare senza musicista, un leggio può essere condiviso o tolto, e singole posizioni, gruppi selezionati o file intere possono stare su una **pedana unica modulare** (modulo standard `2 × 1 m`, oppure `1 × 2 m` con leggio sopra per le percussioni, configurabile nella scheda *Palco*). Le pedane mostrano il tratteggio di separazione tra i moduli, sfumatura di colore per altezza (`20 cm` verde, `40 cm` bianco con leggii scuri ad alto contrasto, `60 cm` rosso fino a `100 cm`) e scelta per singola pedana tra leggio sopra o fuori dalla pedana.
- **Le formazioni ricordano l’allestimento**: leggii condivisi, pedane (con gruppi e posizione del leggio) e strumenti senza musicista si salvano con la formazione e vengono riapplicati ogni volta che la si dispone sul palco.
- **Si parte da un palco vuoto**: si sceglie una formazione per iniziare, oppure si riprende l’ultima pianta con un clic.
- **Materiale da portare**: musicisti previsti, sedie, leggii, pedane per altezza (con conteggio moduli e superficie) e strumenti senza musicista, nel pannello laterale e, se vuoi, nell’esportazione **PDF** con le caselle da spuntare.
- **Archi (`A1`, `A2`, …) e file rettilinee (`F1`, `F2`, …)** modificabili con le maniglie o spostabili interamente con i tasti freccia; ogni fila può passare da arco a linea e viceversa.
- **Selezione multipla**, allineamento, rotazione con maniglia, opzione “sempre rivolto al direttore”.
- **Controlli automatici**, esportazione **PDF**, salvataggio/caricamento progetti **JSON** con scelta del nome file ed export/ripristino completo di tutti i preset di formazioni, disposizioni e palchi, annulla e ripeti illimitati.
- **Google Drive** con salvataggio automatico e gestione dei conflitti.
- **App installabile** e utilizzabile offline.
- **Otto lingue**: la lingua del browser viene riconosciuta da sola e si cambia dalla barra degli strumenti.
- **Qualsiasi schermo**: smartphone (verticale e orizzontale), tablet, portatili e monitor fino al 4K. Sugli schermi piccoli i pannelli laterali diventano cassetti a scomparsa e gli strumenti secondari finiscono nel menu «Altro»; sugli schermi touch c’è lo zoom a due dita e le maniglie sono più grandi.

## Pubblicazione su GitHub Pages

1. Crea un repository pubblico su GitHub e carica tutti i file. Se li trascini dal sito, controlla che sia stata caricata la cartella nascosta `.github`; se manca, creala con **Add file › Create new file** e il percorso `.github/workflows/pages.yml`.
2. **Settings › Pages › Source: GitHub Actions**. Dopo circa un minuto l’app è online su `https://TUO-UTENTE.github.io/NOME-REPOSITORY/`.

I comandi Git e i dettagli sono nel [README in inglese](README.md#publishing-on-github-pages).

## Collegare Google Drive

1. Su [console.cloud.google.com](https://console.cloud.google.com) crea un progetto e abilita **Google Drive API**.
2. In **Google Auth Platform** configura l’app come **Esterna**, aggiungi l’ambito `https://www.googleapis.com/auth/drive.file` e premi **Pubblica app**.
3. In **Client** crea un client **Applicazione web** e, tra le **Origini JavaScript autorizzate**, inserisci solo il dominio `https://TUO-UTENTE.github.io`, senza nome del repository e senza barra finale.
4. Copia l’ID client e salvalo in **Settings › Secrets and variables › Actions › Variables** con il nome `GOOGLE_CLIENT_ID`, poi riavvia il flusso dalla scheda **Actions**.

In alternativa puoi scriverlo in `config.js` oppure incollarlo nella finestra **Drive** dell’app (vale solo per quel dispositivo). L’ID client non è un dato segreto. L’ambito `drive.file` è tra quelli che Google considera non sensibili, quindi di norma non serve la verifica di sicurezza.

## Riferimenti bibliografici

Le tipologie di disposizione citano testi di riferimento: verifica edizioni e pagine prima di riportarli in programmi di sala o lavori di studio.

## Licenza

Licenza MIT: vedi [LICENSE](LICENSE). Prima di pubblicare, sostituisci il segnaposto con il tuo nome o quello della banda.
