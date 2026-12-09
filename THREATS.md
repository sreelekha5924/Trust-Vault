# THREATS.md - TrustVault

Live: https://trust-vault-z4bg.onrender.com
Test accounts: admin@test.com / 123456, user@test.com / 123456

## Threats, Controls and Tests

1. Guessing doc id / IDOR
Threat: Attacker guesses doc id (1, 2, 3) to read other user's doc.
Control: Server checks on EVERY request - owner OR active share. No UI-only check.
Test: As user@test.com, tried to View Doc 1 before share -> Got 403 Denied.
Result: BLOCKED

2. Revoked user reuses old link
Threat: User who was revoked keeps old link and refreshes to keep access.
Control: No cached permission. Every View / Download re-checks shares table in DB.
Test: Admin shared Doc 1 -> User could View. Admin clicked Revoke -> User tried View again -> Got Denied.
Result: BLOCKED

3. View-only user tries to Download
Threat: User with view permission tries to download file.
Control: Server checks permission field. view != download. Download endpoint rejects view-only.
Test: As user@test.com with view only, clicked Download -> Got Denied.
Result: BLOCKED

4. Privilege escalation / Non-owner action
Threat: Shared user tries to share, delete or revoke someone else's doc.
Control: Server checks owner_id == current_user_id for Share / Delete / Revoke.
Test: As user@test.com, tried to Share / Delete Admin's Doc 1 -> Got Denied / Owner only.
Result: BLOCKED

5. Audit tampering
Threat: Attacker / owner edits audit log to hide access.
Control: There is NO API to edit or delete audit logs. Only INSERT on action, SELECT for admin.
Test: Searched code - no UPDATE / DELETE on audit_logs table.
Result: BLOCKED

6. Frontend-only / hidden buttons
Threat: Attacker bypasses UI and calls API directly.
Control: All checks are server-side in server.js, not in HTML. Hiding button does not give access.
Test: Called API directly without share -> Got 403.
Result: BLOCKED

7. Case-sensitivity: User@test.com vs user@test.com - Fixed with LOWER(email)
Threat: Same email with capital letter treated as different account, login/share fails.
Control: Login and Share now use LOWER(email) comparison.
Test: Tried User@test.com - first failed, after fix it works as same account.
Result: FIXED

8. Normal user audit: user@test.com tried View Audit -> Got {"error":"Admin only"}
Threat: Normal user tries to see who accessed what.
Control: Audit endpoint is Admin-only. Server checks role == 'admin'.
Test: As user@test.com, clicked View Audit -> Got {"error":"Admin only"}.
Result: BLOCKED

## Out of Scope
- File encryption at rest - content stored as text for assignment
- Rate limiting / brute-force lockout - not implemented
- Real PDF upload - content stored as text

## Conclusion
All G1, G2, G3, G4, G5 threats are blocked by server-side checks, not by hiding buttons.
Tested by me on phone: admin@test.com + user@test.com, live site, 9 Dec 2026
