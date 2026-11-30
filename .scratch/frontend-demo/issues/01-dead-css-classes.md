# Dead CSS classes in the frontend
Status: ready-for-agent
Tag: hygiene

`frontend/src/styles.css` defines 113 classes. A crude scan finds 65 that no `.tsx` or `index.html` mentions (`wallet-*`, `world-state-*`, `hero-*`, `participant-*`, `prototype-qr-*`, `field-grid`, and more). Some are false positives: `institutional-shell` and `retail-shell` are built as `${shell}-shell` in `App.tsx`.

Fix: delete the classes that no source builds, keep the dynamic ones, and keep `npm test` green (it pins `transition`, `animation` and `gradient` absence). Check each removal against `DESIGN.md` first.

## Comments
