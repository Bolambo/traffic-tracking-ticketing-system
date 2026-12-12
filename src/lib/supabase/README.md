# Supabase integration boundary

Phase 2 contains typed server-side Supabase clients, cookie-based session refresh, and the profiles/roles migration. The publishable key is used for user-scoped operations. The service-role/secret key is restricted to server-only account administration and must never be imported into client components.

Apply ordered migrations with the Supabase CLI against the intended project. Do not make untracked schema edits in the Dashboard. Public sign-up must be disabled in the project's Auth settings; administrator-created invitations are the only account-creation path.

See [`docs/supabase-phase-2-setup.md`](../../../docs/supabase-phase-2-setup.md) for test-project, first-administrator, and disposable-account setup. Do not use production credentials for Phase 2 testing.
