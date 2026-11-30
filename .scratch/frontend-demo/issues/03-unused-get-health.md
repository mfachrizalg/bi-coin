# `getHealth` has no caller
Status: ready-for-agent
Tag: hygiene

`frontend/src/lib/api.ts` exports `getHealth`. Nothing imports it. Either show a backend status chip in the header (useful before a demo) or delete it.

## Comments
