# Frontend audit and demo readiness
Status: done 2026-11-30 except the open tickets below.
Source: plan `~/.claude/plans/since-benchmark-is-done-pure-plum.md`. Supersedes `bi-coin-fabric/.scratch/frontend-compliance-demo/spec.md`.

## Question
Can the frontend carry a live supervisor demo on the kept ledger, and does it say what the ledger does? Before this work it could not. The stack did not start, and the UI used words the glossary forbids.

## Baseline (before any change)
| Check | Result | First error line |
|---|---|---|
| `npm test`, `roles.spec.ts` | 8/8, 7/7 pass | none, the roles spec mocks auth |
| `./start.sh` backend | exits | `signer: read key: open .../distributor.bi-coin/users/User1@distributor.bi-coin/msp/keystore/b35ae70...: no such file` |
| `backend.spec.ts` | fails | login 500, `ECONNREFUSED` (backend down) |
| `study-flow.spec.ts` with `E2E_STUDY=1` | 1 failed, 13 did not run | `E2E_STUDY_USERS has no entry for customer` |

Cause: the CAs and crypto were regenerated on 2026-11-25, so the key file names in `backend/.env` were stale, `User4@distributor` has no certificate, and no login existed for the customer or the compliance officer.

## Findings
`blocker` stops the demo. `misleading` shows the supervisor something untrue. `hygiene` is clutter.

| # | Tag | Finding | State |
|---|---|---|---|
| 1 | blocker | Backend exits on stale key paths and the missing `User4` cert | fixed: logins and identities rewritten (`.env.example`, git-ignored `backend/.env`) |
| 2 | blocker | `customer` login has no Fabric identity, no compliance-officer login | fixed: six logins, see below |
| 3 | blocker | The app database kept legacy `kyc_profiles.risk_level`, `due_diligence_level`, `senior_approval` as NOT NULL. Every `Create pending subject` returned 500 `store KYC profile` | fixed: migration drops them (`postgres_store.go`), regression test against a scratch DB |
| 4 | blocker | The EndUser peer holds no private data, so `Open wallet` and `Pay` failed at endorsement (`private data matching public hash version is not available`) | fixed: customer identities connect through the Distributor peer (`.env.example` comment, `smoke-test.js:24` already routes EndUser reads the same way) |
| 5 | misleading | Every chaincode rejection reached the UI as HTTP 500 "study ledger transaction failed" | fixed: allow-listed rejections map to 422 with fixed texts (`services/rejections.go`), unknown errors stay 500 |
| 6 | misleading | An unmapped failure logged only "see attached details", with no cause | fixed: the log line now carries the endorser text |
| 7 | misleading | UI glossary drift: "Retail Bank", MSP IDs, "study", a Garuda "G", a sidebar citing the retired run `run-20261014-01` | fixed: copy, role labels, wordmark, `RequirementRail` removed |
| 8 | misleading | "Last response" was a raw JSON `<pre>` | fixed: result cards with the JSON under Details, supply panel for Bank Indonesia |
| 9 | hygiene | "study" named this project in code, scripts, docs, ADRs, thesis and paper | fixed, see the rename note in ADR 0024 |
| 10 | hygiene | 65 of 113 CSS classes unreferenced by a crude count (dynamic `${shell}-shell` names are false positives) | ticket 01 |
| 11 | hygiene | `Toaster` is mounted, nothing calls `useToast`; skeleton kinds unused | ticket 02 |
| 12 | hygiene | `getHealth` has no caller | ticket 03 |
| 13 | misleading | Reload logs the user out. The token is in memory on purpose | ticket 04 |
| 14 | misleading | The UI has no transaction history, though FR-04 names it | ticket 05 |
| 15 | hygiene | Tables `operation_journal`, `payment_contacts`, `kyc_provider_checks`, `qris_intents`, `retail_customers` are never written | ticket 06 |
| 16 | hygiene | Old logins stay in `auth_users`, and `bi` still signs in | ticket 07 |
| 17 | hygiene | The `merchant` role and a `wholesale_bank` entry in `generate_specs.mjs` are dead | ticket 08 |
| 18 | misleading | Demo step 4 has no monitoring alert unless rule R1 to R3 fires | ticket 09 |
| 19 | hygiene | Stale pointers: `PRODUCT.md` cites run-20261014-01, diagrams say "Retail Bank", `thesis/listings`, slides | ticket 10 |
| 20 | misleading | The ADR 0023 commit lag can fail a fast follow-up step | existing ticket `benchmark-ladder/04` |

## Logins (`backend/.env.example`, password is `<login>-password`)
| Login | Role | Fabric identity | Gateway peer |
|---|---|---|---|
| `bank-indonesia` | `bank_indonesia` | CentralBank Admin | CentralBank |
| `kyc-reviewer` | `distributor` | Distributor User1 | Distributor |
| `compliance-officer` | `distributor` | Distributor User3 | Distributor |
| `auditor` | `auditor` | Validator Admin | Validator |
| `customer-a`, `customer-b` | `kyc_verified` | EndUser User1, User2 | Distributor |

## Results after the work
| Check | Result |
|---|---|
| `go test ./...` in `backend` | pass (services adds 31 x 2 rejection cases, the unknown-error cases, the legacy-column migration) |
| `go test ./...` in `chaincode/{controls,monetary,payments}` | pass |
| `npm run test:benchmarks` | 113/113 |
| `frontend`: `npm test`, `npm run build`, `tsc` | 9/9, built, clean |
| Playwright live: `roles` | 7/7 |
| Playwright live: `backend` | 1/1 |
| Playwright live: `cdd-flow` (`E2E_FLOW=1`) | 14/14 |
| Playwright live: `demo-path` (`E2E_DEMO=1`) | 8/8 |

`demo-path` runs the five-step story in about one minute: Bank Indonesia sets ceilings and issues, both customers onboard and the reviewer approves them, the reviewer converts and funds, customer-a pays customer-b and a payment over the limit is refused with "The amount exceeds the per-transaction limit.", the compliance officer restricts customer-a, and the Auditor reads the record with no write controls. Each run adds two synthetic subjects and 10 000 rupiah of issuance to the kept ledger.

## Limits of this audit
- The Fabric MCP servers were not reconnected. All three still report "not connected" or "creator org unknown", because their processes hold the identity from before the 2026-11-25 reissue (the wallet file was rewritten, the processes were not restarted). The MCP health check and the `get_transaction_history` checks did not run. Ledger state was read through the backend API (ceilings 2 000 000 and 20 000 000, wholesale, retail and total supply) and through the peer logs. Restart the servers with `/mcp`, then repeat the checks.
- The audit report does not change the cited evidence. See ADR 0024.
