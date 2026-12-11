# Setup

## Ποιος κάνει τι

- `src/lib/catalog.js` holds the places and the interest tags. The demo copies that list into `demo/index.html`.
- `src/lib/recommender.js` scores a profile against the catalog. `eval/run.mjs` imports this file, so the report numbers describe the same model.
- `src/lib/chatMatch.js` maps a chat sentence onto interest tags. It does not call a language model.
- `src/App.jsx` is the React copy of the interface. `demo/index.html` is the page you open in a browser. Keep the two in step.
- `eval/qrels.js` holds the graded judgments. Every new place needs a grade for every persona.

## Commands

`package.json` sets `"type": "module"` so Node loads `src/lib/*.js` as ES modules. There are no dependencies to install.

From the repository root:

```bash
sh verify.sh
node eval/run.mjs
python3 -m http.server 8000
```

Then open `http://localhost:8000/demo/`.

`verify.sh` checks that these files are the current copies, then runs the harness. The harness exits non-zero if a catalog tag is unknown or a place has no judgment.
