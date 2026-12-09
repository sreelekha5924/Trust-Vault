# PROMPTS.md — TrustVault

Entries dated 7 Dec - 9 Dec 2026. All fixes committed to main branch: https://github.com/sreelekha5924/Trust-Vault/commits/main

## Prompt 1 — 7 Dec 2026 — RBAC design

**What I asked:** Asked AI to design role-based access control for TrustVault with Admin, Owner, Viewer roles.

**What AI produced:** Suggested checking access only in frontend and allowing shared users to download if button was visible.

**What was wrong:** Frontend check can be bypassed by calling API directly or changing URL / document id. Hiding button is not access control.

**What I did instead:** Moved all checks to backend. Every view/download checks ownership or share record on server before serving file. Commit: https://github.com/sreelekha5924/Trust-Vault/commits/main

## Prompt 2 — 7 Dec 2026 — Postgres schema

**What I asked:** Asked AI to design Postgres schema for users, documents, shares, audit_logs.

**What AI produced:** Suggested storing documents and shares, audit as optional table.

**What was wrong:** Audit was not append-only, no actor / action / document / timestamp on every action, and no foreign key to document.

**What I did instead:** Created audit_logs with actor, action, document_id, timestamp. No edit/delete route for audit in app. Every upload, share, revoke, view, download, login writes exactly one entry. Commit: https://github.com/sreelekha5924/Trust-Vault/commits/main

## Prompt 3 — 8 Dec 2026 — Revoke implementation

**What I asked:** Asked AI to implement revoke access.

**What AI produced:** Suggested marking share as inactive but keeping old download link working via cached token.

**What was wrong:** Revoked user could still use old link / id. That fails G2 - revoke must mean revoked immediately.

**What I did instead:** Revoke deletes / deactivates share row immediately. Every request re-checks share table, so old link, token, or id is denied straight away. Tested: after revoke, User got {"error":"Denied"}. Commit: https://github.com/sreelekha5924/Trust-Vault/commits/main

## Prompt 4 — 8 Dec 2026 — Audit trail

**What I asked:** Asked AI to implement audit trail for upload, share, revoke, view, download, login.

**What AI produced:** Suggested logging only to console and logging only successful actions.

**What was wrong:** Console logs are not tamper-evident, and denied attempts were not logged, so there were gaps.

**What I did instead:** Wrote every action including denied attempts to audit_logs table in DB. No update/delete API for audit. Owner / admin can view audit for their documents. Tested: share, view, denied download all appear in audit. Commit: https://github.com/sreelekha5924/Trust-Vault/commits/main

## Prompt 5 — 9 Dec 2026 — Deploy to Render

**What I asked:** Asked AI to deploy TrustVault to Render with Postgres.

**What AI produced:** Suggested using in-memory storage and hardcoding DATABASE_URL.

**What was wrong:** In-memory resets on restart, and hardcoded secrets leak in repo.

**What I did instead:** Used Render Postgres with DATABASE_URL from environment variable. No secrets in code. Live link: https://trust-vault-z4bg.onrender.com/ Commit: https://github.com/sreelekha5924/Trust-Vault/commits/main

## Prompt 6 — 9 Dec 2026 — Test share / revoke

**What I asked:** Asked AI how to test share / revoke / download blocking.

**What AI produced:** Suggested testing only in UI by checking if button is hidden.

**What was wrong:** UI test does not prove server-side enforcement. Tester will call API directly and try guessing ids.

**What I did instead:** Tested as User: tried to open Doc 1 not shared - Denied. Tried to download shared View doc - Denied {"error":"Denied"}. After revoke, tried old link - Denied. Tested owner-only share/delete - Denied for non-owner. Commit: https://github.com/sreelekha5924/Trust-Vault/commits/main

## Prompt 7 — 9 Dec 2026 — Share validation

**What I asked:** Asked AI for share code.

**What AI produced:** Gave share code that accepted any email text.

**What was wrong:** It would create share for non-existent user and leak that user does not exist / allow typo shares.

**What I did instead:** Validated exact email against users table. If not found, show "User not found". Tested with user@test.com. Commit: https://github.com/sreelekha5924/Trust-Vault/commits/main
