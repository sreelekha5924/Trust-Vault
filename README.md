# TrustVault - Secure Document Sharing

Wrong person cannot reach a file. Every access proved.

Live: https://trust-vault-z4bg.onrender.com
Repo: https://github.com/sreelekha5924/Trust-Vault

## Auth
Session login, bcrypt password. Authorisation in canAccess(user,doc):
Admin -> ALLOW, Owner -> ALLOW with view/download, Public -> ALLOW, Else -> DENY.
Every decision returns allowed + reason.

## Features
- Login / Logout with 2 roles: admin, user
- Upload document (owner only)
- Share document to user with view / download permission
- Revoke share - revoked user immediately gets Denied
- Delete document - owner only
- View Audit logs - admin only
- RBAC enforced server-side on every request

## Run
npm install
DATABASE_URL=<Neon URL> node server.js

## Test Accounts
Admin: admin@test.com / 123456
User: user@test.com / 123456

## Live
https://trust-vault-z4bg.onrender.com

## How to Test (2 mins)
1. Login as admin@test.com -> Upload a doc
2. Share it to user@test.com with view
3. Logout -> Login as user@test.com -> View works
4. Login as admin -> Revoke -> Login as user -> View = Denied
5. As user, click View Audit -> {"error":"Admin only"}

## Files
- server.js - API + RBAC + Audit
- public/index.html - UI
- THREATS.md - Threat model
- PROMPTS.md - AI prompts, where AI was wrong
