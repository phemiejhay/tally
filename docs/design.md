# Tally Design

## Goal

An offline-first app for small shops to record sales, track stock, and keep a
record of who owes them money. It must work fully without internet and sync
safely when the connection returns.

## Users

- **Owner:** full access. Manages products, prices, staff, customers, debts and reports.
- **Staff:** can record sales, look up products and customers, and take debt
  payments. Cannot change prices, delete records, or see profit reports.

## Scope for v1

- Products and stock levels
- Record a sale (cash or on credit)
- Customers and what each one owes
- Debt payments
- Daily sales and low-stock reports
- Owner and staff accounts
- Paystack test-mode payments (last)

Out of scope for v1: multiple branches, barcode scanning, SMS reminders,
PDF receipts, supplier ordering.

## The ledger rule

Stock and debt are never stored as a single editable number. Stock is the sum
of stock movements (+10 restock, -2 sale, -1 adjustment). A customer's debt is
the sum of debt entries (charges are positive, payments are negative).
Because entries from different devices simply add together, two phones
working offline can sync without overwriting each other's changes.
Only descriptive fields like a product name or price use "latest edit wins".

## Money rule

All money is stored as whole integers in kobo (₦125.50 is 12550). Decimals are
never used for money, because floating-point numbers cause rounding errors.
Amounts are converted to naira only when displayed.

## Architecture

1. **UI (React):** reads and writes only the local database. It never waits on the network.
2. **Local DB (IndexedDB via Dexie):** the working copy of the data on the device,
   plus an outbox of changes waiting to sync.
3. **Sync engine:** when online, pushes the outbox to the server and pulls new
   changes using a cursor.
4. **API (Node and Fastify):** authentication, role checks, and the sync endpoints.
5. **PostgreSQL:** the shared source of truth across devices.

Records get their IDs (UUIDs) on the device, so a sale made offline already has
an identity before it ever reaches the server.

## Build order

0. Setup, data model, design tokens
1. Warm-up: products list with React, TypeScript and Dexie
2. App shell, navigation, responsive layout
3. Offline-only app: products, sales, stock ledger
4. Customers, debts, payments
5. Reports, then server, auth and roles
6. Outbox, sync, conflict handling and tests
7. PWA install and offline support, Paystack test payments, deploy, pilot

## Deletes

Records are soft-deleted (deletedAt is set) so other devices can learn about the deletion when syncing.

## Stock and sales (implemented)

- Stock is the sum of stockMovements for a product. It is never stored on the product.
- A sale and its negative stock movements are written in one IndexedDB transaction,
  so a sale can never half-save.
- The Sell screen blocks overselling on this device. After syncing, two devices
  could push stock slightly below zero, which the ledger records honestly.
  The owner will be warned (sync phase).
- Cart totals are derived from the cart on every render, never stored.

## Customers and debt (implemented)

- Debt is the sum of debtEntries for a customer: credit sales are positive,
  payments are negative. It is never stored as one number.
- A credit sale writes the sale, its stock movements and its debt entry in a single
  transaction.
- A paid-in-full sale creates no debt entry.
- Payments are checked inside a transaction so a customer can't overpay.
- Known gap: no part-payment at the till and no customer editing or deleting yet.

## Reports (implemented)

- Reports are calculated from the ledgers and sales on each render, never stored.
- Summary logic lives in pure functions (features/reports/summarise.ts), tested with Vitest.
- Days are grouped in the device's local time, stepping through the calendar with
  setDate so daylight-saving changes don't create wrong days.
- "Debt payments in" is the sum of negative debt entries, shown as a positive amount.
- Profit needs a cost price per product. Planned together with owner-only access.
- Demo data (dev builds only) follows the ledger rules so it can't hide real bugs.

## Debugging some error

Unresolved yet

## Server (implemented)

- Fastify + TypeScript API in /server, PostgreSQL on Neon, plain SQL migrations
  applied in order and recorded in \_migrations.
- Money is bigint kobo and times are bigint milliseconds, identical to the app.
- Passwords: scrypt with a random salt, compared in constant time.
- Auth: JWT (7 days) containing user id, shop id and role.
- The shop id always comes from the verified token, never from the request body.
- Roles: owner can manage staff; staff cannot.
- Synced tables have no foreign keys (except shop) so records can arrive in any order.
- Known gaps: no login rate limiting, no refresh tokens, no password reset,
  no email verification. Planned before real users.

## Sessions (implemented)

- The session (token + user) is saved in localStorage and exposed to React with useSyncExternalStore.
- Signing in needs the network. Staying signed in does not: an expired token never logs
  anyone out. It only stops syncing (shown in the sync badge in 7c).
- Logging out hides the app but keeps this shop's data on the device.
- Signing in as a different shop asks for confirmation and clears local data first.
- The first sign-in on a device adopts data created before login.
- Trade-off: the token in localStorage can be read by any script on the page, so the app
  must never inject untrusted HTML. Cookies would avoid that but complicate offline use.

## Outbox and push (implemented)

-- Every write queues an outbox entry in the SAME transaction as the data
(transactional outbox). A record can't exist without being queued.

- The outbox stores only (table, recordId). Push reads the CURRENT record, so many
  edits collapse into one change.
- Entries are deleted only after the server answers successfully. Network failures keep them.
- Push is safe to repeat: ledger tables are append-only (on conflict do nothing);
  products and customers are last-edit-wins by updatedAt, and a row can only be
  updated by its own shop.
- The server validates every field, ledger signs, sale totals and clock times, and
  rejects bad records one at a time using savepoints.
- shop_id and created_by always come from the token, never from the device.
- Staff may record sales, take payments and add customers. They may not change
  products, restock, adjust or delete. The UI does not hide these yet.
- Known gaps: rejected changes are dropped from the outbox, so a device and the
  server can disagree; "N waiting" counts records, not sales.

## Pull and automatic sync (implemented)

- A device asks for "everything after server number N" (server_seq). The cursor is saved in
  the same IndexedDB transaction as the downloaded data, so a change can never be skipped.
- Pull never writes to the outbox. Otherwise changes would bounce between devices forever.
- Merge rules: ledger rows are only ever inserted. Products and customers: latest updatedAt wins,
  and an exact tie takes the server's copy so devices converge.
- Server numbers are handed out at insert but visible at commit. To avoid skipped numbers,
  pushes for one shop are serialised with an advisory lock, and pulls read one repeatable-read
  snapshot across all tables.
- A sync is always push first, then pull. Only one runs at a time.
- Triggers: shortly after a change (debounced), on open, on reconnect, when the tab becomes
  visible, and every 30 seconds.
- An expired token never logs anyone out. Sync stops retrying with it and the badge asks the
  user to sign in again; their data stays on the device.
- Overselling across devices is allowed by the ledger and shown as "Oversold N" for the owner.
- Known gaps: there is no UI to edit products or customers yet (the merge rule is covered by
  unit tests only); rejected pushes are dropped; the "shopId" stored on local records is a
  placeholder (the server always uses the token); a device with a badly wrong clock gets
  its changes rejected; staff receive the whole shop's data on pull.
- Reminder: opening the app with no network only works once the app shell is cached.
  That is the PWA phase.

  ## PWA and offline shell (implemented)

- A build step writes dist/sw.js from pwa/sw-template.js, with the list of every built file
  and a build id hashed from their contents. A changed file means a new cache name.
- Install is all-or-nothing, so a version is never half-saved.
- Fetch: saved copy first, network only for files that were never saved. Page opens (any URL)
  get index.html, and the app's router decides what to show. Other sites and the API are
  never intercepted. Offline data lives in IndexedDB, not in the worker's cache.
- Updates download quietly. The user chooses when to switch ("Update now" / "Later"). We never
  call skipWaiting on our own, so a sale in progress is never interrupted.
- The worker is only registered in production builds.
- Fonts are self-hosted so the app looks the same offline.
- The app asks the browser for persistent storage, so low disk space can't delete shop data.
- Known gaps: the very first visit needs a connection; the app only syncs while it is open
  (no background sync); iPhones have no install button, so users add it from the Share menu;
  a phone needs HTTPS to run the worker.
