# Security Spec — CronoNavegador Carteira BTC

## 1. Data Invariants
1. A `Wallet` document at `/wallets/{walletId}` can only be created, read, or updated by the authenticated, email-verified user whose `request.auth.uid == walletId` and `data.ownerId == request.auth.uid`.
2. Immutable wallet fields (`ownerId`, `btcAddress`, `networkMode`, `createdAt`) cannot be altered after creation.
3. Numeric balances (`fiatBalanceBrl`, `btcBalance`, `totalInvestedBrl`) must always be non-negative and bounded.
4. `WalletTransaction` records at `/wallets/{walletId}/transactions/{txId}` can only be created by the verified owner of the parent wallet (validated via `get()`), must use `request.time` for `createdAt`, and are strictly immutable (`update` and `delete` denied).
5. All `create` operations enforce exact key allowlists (`hasAll` + `hasOnly`) to block shadow/ghost fields.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated read**: `GET /wallets/userA` with `auth: null` -> `PERMISSION_DENIED`.
2. **Cross-user read**: `GET /wallets/userA` as `userB` -> `PERMISSION_DENIED`.
3. **Unverified email write**: `CREATE /wallets/userA` with `email_verified: false` -> `PERMISSION_DENIED`.
4. **UID mismatch**: `CREATE /wallets/userA` as `userA` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
5. **Shadow field injection**: `CREATE /wallets/userA` with extra `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Invalid BTC address**: `CREATE /wallets/userA` with `btcAddress: "invalid"` -> `PERMISSION_DENIED`.
7. **Negative balance**: `UPDATE /wallets/userA` with `btcBalance: -1` -> `PERMISSION_DENIED`.
8. **Mutating immutable btcAddress**: `UPDATE /wallets/userA` changing `btcAddress` -> `PERMISSION_DENIED`.
9. **Spoofed timestamp**: `CREATE /wallets/userA` with client-supplied `createdAt` != `request.time` -> `PERMISSION_DENIED`.
10. **Oversized doc ID**: `CREATE /wallets/userA/transactions/<200-char-id>` -> `PERMISSION_DENIED`.
11. **Mutating transaction ledger**: `UPDATE` or `DELETE` on `/wallets/userA/transactions/tx1` -> `PERMISSION_DENIED`.
12. **Blanket list query by non-owner**: `LIST /wallets/userA/transactions` as `userB` -> `PERMISSION_DENIED`.
