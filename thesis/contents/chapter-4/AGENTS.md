# AGENTS.md: BAB IV: Hasil dan Pembahasan

## Chapter identity

- **Chapter:** BAB IV: Hasil dan Pembahasan
- **File:** `contents/chapter-4/chapter-4.tex`
- **Purpose:** Present and discuss implementation results and performance; compare with prior work.
- **Position:** Core evidence chapter. Every conclusion in Bab V must trace to data here.

Shared rules, Bahasa policy, and the supervisor persona: `../../AGENTS.md`.

---

## Current structure

`chapter-4.tex`, in order:
1. `\section{Hasil Implementasi Sistem}`
   - Jaringan Hyperledger Fabric
   - Chaincode Studi Rupiah Digital
   - Backend API (`tab:peran`: role access table)
   - Hasil Pengujian Fungsional (30/30 scenarios, 296/296 API cells, 28/28 validation, 45/45 actions; SRS mapping FR-01..05, NFR-02)
2. `\section{Hasil Evaluasi Kinerja Final}`: host and commit-barrier record (`tab:lingkungan-kinerja-final`, TBD until the evidence run), the fixed-ladder protocol of ADR 0022 on `transfer-retail` (10, 25, 50, 75, 100 ops/s, 60 s, one repeat, spread not measured), NFR-04 (TBD), NFR-05 (manifest, one repeat only).
3. `\section{Perbandingan Hasil Penelitian dengan Hasil Terdahulu}`: `tab:perbandingan-cbdc` (Aryani 2023, PoC Proyek Garuda 2024, Penelitian ini), scope only, no performance row and no TPS from other systems (ADR 0021 decision 3, kept by ADR 0022), Rohmalia paragraph, scope caveat.
4. `\section{Hasil Uji Kontrol pada Lingkungan Terisolasi}`: test conditions; `tab:ch4-kapasitas-kontrol` (4 workloads, median and range), `tab:ch4-sebab-gagal`, `tab:ch4-latensi-kinerja` (4 rows, min/median/p95/max), `tab:ch4-kurva-beban` (25 to 150%), `tab:ch4-sumber-daya-kontrol`. Subsection `Pembahasan`, which states the no-CDD-free-baseline limitation.

Ch4 refers to `fig:ch3-study-sequence-*`, which live in Bab III. This chapter has no figure environments of its own.

## Chapter rules

- Open by restating T1 and T2 in order, by name.
- Each result follows this pattern: table or figure, then "Hasil pada Tabel X menunjukkan bahwa ...", then interpretation, then baseline comparison.
- Numbers come only from the canonical Caliper run. Never alter a reported number. Never estimate. Keep TBD cells until that run lands.
- Every number must be reproducible from the Caliper output. State units: TPS, s, ms, % CPU, MB.
- Decimal comma, thousands dot. Round to 1 decimal for TPS and 2 decimals for latency in ms.
- Report failures and negative results in the text.
- Ch4 does not redefine metrics. Ch3 holds the definitions.

## Writing guideline

Shared patterns: `../../AGENTS.md` § Reference-thesis patterns. The rules below are for Bab IV only (deren p67–96, grandiv p76–94).

- Length: deren has 30 pages and 10,968 words; grandiv has 19 pages and 5,548 words. Bi-coin has 12 pages and 2,917 words. Keterbatasan and Ancaman Validitas need no canonical run, so write them now.
- Opening: restate T1 and T2 in order, and say which dimension each result serves. Grandiv: "Hasil disajikan dalam tiga dimensi evaluasi yang berkorespondensi dengan tujuan penelitian ..." (p76). Deren: "... menjawab tiga tujuan penelitian ..." (p67).
- Results: announce the table, show it, then "Hasil pada Tabel X menunjukkan bahwa ..." (grandiv p76). The next paragraph gives the mechanism: "Penurunan ini bukan semata ..., melainkan konsekuensi arsitektural ..." (deren p88).
- Bar charts: a value label on each bar. Name the ±1 SD bars and the run count in the text (grandiv p77). Use a log axis when values span orders of magnitude (grandiv Gambar 4.21, p77).
- Two-panel figures: describe each panel in the text, "panel kiri ..., sedangkan panel kanan ..." (grandiv p77, p81).
- Ablation table: one row per configuration, one ✓/× column per component, and a final "Tingkat (%)" column (grandiv Tabel 4.3, p81).
- Parameter sweep: draw the threshold as a dashed line, and show where the outcome changes (grandiv Gambar 4.24, p81).
- Baseline comparison: mark cells with a caveat (†, ‡) and explain each mark in the next paragraph. Read the numbers as context, not parity: "lebih tepat dibaca sebagai konteks ruang lingkup implementasi daripada pernyataan kesetaraan langsung" (grandiv p90).
- Pembahasan has three parts: implications ("Implikasinya, ...", grandiv §4.5.1, p91), limitations, and validity threats.
- Keterbatasan: split into methodological and theoretical limits. Each gives its number and what it does to the claim (grandiv §4.5.2, p92).
- Ancaman Validitas: four categories, internal, external, construct, and reproducibility, framed by Campbell and Stanley (grandiv §4.5.3, p93). Each category ends with its residual risk and why the main claim still holds: "... tidak melemahkan kesimpulan utama" (grandiv p93). Bi-coin's chapter spec makes this optional, but root rule R5 needs the same content.
- Reproducibility: name the exact version or snapshot of every tool. A floating tag or slug cannot be reproduced; grandiv says this of its model slugs (p94). Pin Fabric 2.5.16 and Caliper 0.6.0, and publish the raw Caliper output.
- Not adopted: "mendukung hipotesis" (grandiv p91). Bi-coin states no hypothesis. Also not adopted: grandiv's "100%" reliability claims for general security (Bab V, p95).

## Supervisor checks

From `thesis_deren.pdf` and `thesis_grandiv.pdf`, Bab IV:
- The opening restates Tujuan 1 and Tujuan 2 in order (fixed 2026-11-05). The functional results, in subbab Hasil Pengujian Fungsional and Hasil Uji Kontrol pada Lingkungan Terisolasi, answer Tujuan 2.
- Each result follows the table, then interpretation, then comparison pattern above.
- A dedicated Keterbatasan section is required. Limitation prose is scattered across the chapter, and Bab V has a separate limitations paragraph. Consolidate.
- Ancaman Validitas is optional. None today.
- Prior-work comparisons carry the caveat "konteks, bukan kesetaraan langsung" (`thesis_grandiv.pdf`, Tabel 4.9). `tab:perbandingan-cbdc` already has the caveats: keep them.
- State the run count or random seed for every benchmark. `thesis_deren.pdf` and `thesis_grandiv.pdf` both do this. Missing today.
- Unit tests vs correctness: the functional section counts unit tests (around line 108), but a later section excludes them (around lines 129 and 259). Pick one definition.
- Scenario count: "30 dari 30 skenario fungsional" against 31 correctness scenarios in `case-catalog.json`. Reconcile.
- Environment: Bab III `tab:lingkungan-uji` is the full disclosure table (Fabric 2.5.16 per ADR 0012). `tab:lingkungan-kinerja-final` holds only the run-recorded host facts and commit-barrier statistics, TBD until the evidence run.
- Performance tables are TBD: `tab:ch4-tingkat-beban` (per level), `tab:ch4-sebab-gagal`, `tab:ch4-sumber-daya-kontrol`, `tab:ch4-memori-tingkat`, `tab:ch4-jaringan-tingkat`, plus the placeholder `fig:ch4-tangga-laju`. Fill them from `capacity.json` and `summary.json` of the one evidence run (ADR 0022). Replace the dashed placeholder with the two-panel figure then. No median, range, or standard deviation (one repeat). Labels are no-loss, client-bound, loss.
- No performance comparison with other systems, Garuda included (ADR 0021, user decision 2026-11-26).
- If code listings are added, explain each line or move the listing to the Lampiran.

## Constraints

- Cite only keys in `references.bib`.
- Do not change section title strings unless the user asks.
- Do not claim a result the Caliper output does not show. Report unexpected results honestly.
- Cross-chapter references: "sesuai dengan skenario pengujian pada Bab III", "seperti dijelaskan pada Bab II".
- Every table and figure has a `\label{}` and a `\caption`.
- Never put `network/.env.study` values in the thesis.
