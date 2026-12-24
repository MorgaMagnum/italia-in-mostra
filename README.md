# Italia in mostra
- `node aggiorna.mjs` legge le fonti e scrive `pubblica/eventi.js`. Gira ogni notte su GitHub Actions.
- `fonti.json` musei letti in automatico, `curati.json` mostre inserite a mano, `permanenti.json` collezioni sempre visibili.
- `SOLO='Mart|Mudec' node aggiorna.mjs` prova poche fonti senza scrivere. `node prova.mjs` verifica la lettura delle date.
- `python sorgenti/costruisci.py` ricompone `pubblica/index.html` dopo una modifica grafica.
- `node prove/pagina.cjs` prova la pagina nel browser (serve `playwright-core`).
