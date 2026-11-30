# Old bootstrap logins remain in `auth_users`
Status: ready-for-human
Tag: hygiene

Bootstrap inserts with `ON CONFLICT DO NOTHING` (`postgres_store.go`), so the earlier rows stay. `bi` still signs in with `bi-password` and maps to no identity. The same holds for `retail-bank`, `wholesale-bank`, `wholesale-bank-2`, `merchant` and `customer`.

SQL, to run only after the user says yes:

```sql
DELETE FROM auth_users WHERE username IN ('bi','retail-bank','wholesale-bank','wholesale-bank-2','merchant','customer');
```

It removes login rows only. No ledger state changes.

## Comments
