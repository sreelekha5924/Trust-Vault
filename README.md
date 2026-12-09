# TrustVault - Secure Document Sharing
Wrong person cannot reach a file. Every access proved.
## Auth
Session login, bcrypt password. Authorisation in canAccess(user,doc):
Admin -> ALLOW, Owner -> ALLOW, Shared -> ALLOW with view/download, Public -> ALLOW, Else -> DENY.
Every decision returns allowed + reason.
## Run
npm install
DATABASE_URL=<Neon URL> node server.js
## Test Accounts
Admin: admin@test.com / 123456
User: user@test.com / 123456
## Live
https://YOUR-RENDER-LINK.onrender.co
