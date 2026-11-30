# Stale pointers left outside the code
Status: ready-for-human
Tag: hygiene

- `PRODUCT.md` lines 62 and 64 cite `run-20261014-01`, a retired run. Point them at the current correctness suite.
- `docs/diagrams/{activity,use-case}`, the Mermaid and draw.io sources and `activity-diagrams.puml` still say "Retail Bank" and "Distributor Bank". They are thesis figure sources, so changing them needs the figures re-rendered and the captions checked.
- `thesis/listings/*` is an unreferenced snapshot of old network files with `study` names. Regenerate or delete it.
- `powerpoint/slide-prompts.md` and the defence brief mention a "primary study" of a retired design.
- Existing tickets under `.scratch/` still use old file names.

## Comments
