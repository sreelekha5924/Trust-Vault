# PROMPTS.md - TrustVault

## How I Used AI
I used Meta AI to help design, build, debug and write docs.
I did NOT blindly copy. I tested every suggestion as admin@test.com + user@test.com on live site.

## Prompts I Used
1. Asked AI to design RBAC + canAccess logic - Used in server.js
2. Asked AI to design Postgres schema - Used for Neon tables
3. Asked AI to implement revoke-immediate - Used DELETE FROM shares
4. Asked AI to implement audit trail - Used INSERT only
5. Asked AI to deploy on Render - Used npm install / node server.js + DATABASE_URL
6. Asked AI how to test share / revoke / audit - Tested as admin, then as user, checked denied vs allowed

## Where AI Was Wrong

### Wrong 1: Email Case-Sensitivity - MY REAL BUG
AI said: "Login with User@test.com will work"
Reality: It FAILED with "No user".
Why: DB stored user@test.com lowercase, query was WHERE email=$1 - Postgres is case-sensitive.
My Fix: Used lowercase user@test.com to login, and changed query to WHERE LOWER(email)=LOWER($1) for login and share.
Lesson: AI assumed case-insensitive, Postgres is not.

### Wrong 2: Frontend-Only Hide Download Button
AI gave: Hide download button in HTML for view-only users.
I rejected: Attacker can call API directly.
My Fix: Added server-side check in server.js - view != download, download endpoint rejects view-only.
Lesson: Security must be server-side, not UI-only.

### Wrong 3: In-Memory Audit Log
AI gave: In-memory auditLog array.
I rejected: Needs real Postgres, restarts would erase logs.
My Fix: Changed to Neon Postgres, INSERT only, no UPDATE/DELETE route.
Lesson: Audit must be persistent and tamper-proof.

### Wrong 4: UI Confusion - Dropdown vs View Button
AI said: "Tap View"
Reality: I kept tapping the permission dropdown (view/download) thinking it was View button.
My Fix: Learned dropdown is for share permission, View button is on left side of row. Closed popup and tapped correct button.
Lesson: AI did not explain UI layout. I learned by screenshot testing.

### Wrong 5: Share Needs Exact Email
AI said: "Share to user"
Reality: Share failed when I typed User@test.com with capital U.
My Fix: Used exact lowercase user@test.com and it returned {"ok":true}.
Lesson: Need exact match / LOWER() fix.

### Wrong 6: Pushing .env
AI suggested pushing .env.
I rejected: Added .gitignore, rotated password.
Lesson: Secrets must never go to GitHub.

### Wrong 7: Test Docs Cleanup
AI did not warn me test uploads stay in DB.
Reality: I created junk docs titled user@test.com by typing in wrong field.
My Fix: Deleted junk docs as admin, kept only clean Test Doc.
Lesson: Test data must be cleaned before submission.

## Where AI Was Right
- Audit must be server-side, not UI-only - Verified, audit shows actor + action + allowed.
- Revoke must re-check DB every time - Tested, revoke works.
- RBAC must be tested with 2 accounts - Did admin@test.com and user@test.com.

## What I Did Myself (No AI)
- All manual testing on phone - login, upload, share, revoke, audit screenshots
- Finding case-sensitivity bug by reading error message
- Deciding test accounts and cleaning junk docs
- Writing THREATS.md from my real tests

## Conclusion
AI helped me build faster, but I found and fixed 4 bugs AI missed. Final security was proved by my own manual testing, not by trusting AI.
