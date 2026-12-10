// =============================================================================
// FILE: apps/web/src/components/owner/LogoutButton.js   (Week 31 Day 5, the Log out button)
// =============================================================================
//
// RELATED FILES
//   apps/web/docs/src/components/owner/LogoutButton.md  .. the guide for this file
//   apps/web/src/hooks/useLogout.js  .. does the work
//   apps/web/src/app/(authed)/settings/page.js  .. draws this button
//   apps/web/src/components/owner/NavIcon.js  .. the logout icon
//
// WHY THIS FILE EXISTS
//   The Log out button on Settings. It only draws; the hook does the work.
//
// WHY IMPORTANT
//   Owners had no way to log out at all before.
//
// DANGER
//   If it navigated before the hook finished, the cookie could remain. It never does: the hook decides.
//
// WHAT IT SOLVES
//   Real life: leaving a shared phone safely.
//
// SYSTEM DESIGN
//   Layer: component (client). Flow: Settings page -> [LogoutButton] -> useLogout -> API. In: nothing. Out: a button and an error line.
//
// SYSTEM DESIGN PRINCIPLE
//   Thin shell over a hook.
//
// RULES
//   - Shows Logging out... while working.
//   - Shows the error under the button.
//   - Same row look as the other Settings rows.
//
// WHY IT IS USED
//   Settings needs one.
//
// PRACTICAL EXAMPLE
//   <LogoutButton />
//
// DECISIONS
//   On Settings, not in the header, to keep the header calm; the hook allows adding another later.
//
// WHERE USED
//   settings/page.js.
//
// TRADEOFFS
//   One extra tap to reach it, in return for no accidental logouts.
//
// HOW TO USE
//   Place <LogoutButton /> in any client or server page.
//
// REUSE IN FUTURE PROJECTS
//   1. Salon app: same button on its account page.
//   2. School fee tracker: same.
//   Copy checklist: the files in RELATED FILES; no extra packages. First test to run: the matching tests/*.test.mjs. Rahisisha-specific: the rows and wording. General: one list that drives a grouped settings page.
//
// WHEN SOMETHING GOES WRONG
//   See useLogout guide.
//
// EXPLAINED PIECE BY PIECE
//   It calls useLogout, draws a row with the logout icon, and the error text when there is one.
// =============================================================================
'use client';

import NavIcon from './NavIcon';
import { useLogout } from '../../hooks/useLogout';

// LogoutButton() -> a full-width row styled like the other Settings rows.
export default function LogoutButton() {
  const { logout, loading, error } = useLogout();
  return (
    <div>
      <button type="button" onClick={logout} disabled={loading} className="flex min-h-[48px] w-full items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 text-left text-sm font-semibold text-red-600 hover:bg-gray-50 disabled:opacity-60">
        <NavIcon name="logout" className="h-[18px] w-[18px]" />
        {loading ? 'Logging out...' : 'Log out'}
      </button>
      {error && <p role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
