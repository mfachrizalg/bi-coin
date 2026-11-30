# A page reload signs the user out
Status: wontfix
Tag: misleading

The access token lives in memory only (`lib/api.ts`, pinned by `contracts.test.mjs`). A reload or a new tab returns to the login form. This is a deliberate choice, not a defect.

Demo rule: one browser tab per login, and do not reload. Revisit only if the supervisor asks for session persistence, and then use an `HttpOnly` cookie, not `sessionStorage`.

## Comments
