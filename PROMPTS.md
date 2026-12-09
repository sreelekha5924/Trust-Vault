# PROMPTS.md
1. Asked AI to design RBAC + canAccess logic - Used in server.js
2. Asked AI to design Postgres schema - Used for Neon tables
3. Asked AI to implement revoke-immediate - Used DELETE FROM shares
4. Asked AI to implement audit trail - Used INSERT only
5. Asked AI to deploy on Render - Used npm install / node server.js + DATABASE_URL
Where AI was wrong:
- AI gave in-memory auditLog array, I rejected - needs real Postgres, changed to Neon.
- AI gave frontend-only hide download button, I fixed to server-side check.
- AI suggested pushing .env, I rejected - added .gitignore, rotated password.
