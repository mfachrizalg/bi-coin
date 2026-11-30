# Demo step 4 has no monitoring alert by default
Status: needs-triage
Tag: misleading

Step 4 of the story says the compliance officer confirms a monitoring alert into an LTKM draft. Alerts come from rules R1 to R3 (`services/monitoring.go`): holdings near the unverified ceiling, velocity, and structuring. The demo path sends one payment, so none fires, and `demo-path.spec.ts` confirms an alert only if one exists.

Options: add three payments just under the per-transaction limit to the story (rule R3), or drop the alert from the story and show an empty alert list. Check the thresholds in `.env.example` first.

## Comments
