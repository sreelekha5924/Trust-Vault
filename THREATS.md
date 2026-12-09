# THREATS.md
1. Unauthorised access by guessing ID: Attacker logs in as user, tries /api/view/1. Mitigation: canAccess() server-side. Tested: user got 403.
2. Revoked link reuse: After revoke, old link tried again. Mitigation: DELETE FROM shares, no token/cache. Tested: 403 immediately.
3. View-only downloads: User with view tries /api/download. Mitigation: Check permission=='download'. Tested: 403.
4. Privilege escalation: Non-owner tries /api/share. Mitigation: Only owner/admin. Tested: 403.
5. Audit tampering: Attacker tries to delete audit. Mitigation: No DELETE/UPDATE route, INSERT only. Tested: No route exists.
6. Frontend-only security: Hiding button. Mitigation: All checks in server.js, UI is only display. Tested: Direct API call blocked.
