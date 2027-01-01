# Project Rules & Security Baseline

## Security (Mandatory)
1. **No secrets in client code:** Never hardcode private API keys, tokens, or `service_role` keys in `js/` or `index.html`. Only `SUPABASE_URL` and the public `sb_publishable_...` key are allowed on the frontend.
2. **External APIs with keys:** Always proxy keyed third-party APIs through Supabase Edge Functions (`media-proxy` or dedicated functions) with secrets stored in Supabase Edge Function Secrets and user verification via `supabase.auth.getUser()`.
3. **Database RLS & Constraints:** Every new Supabase table MUST enable Row Level Security (`alter table ... enable row level security`) with explicit policies and server-side `CHECK` constraints for field lengths, ranges, and URL formats.
4. **No Base64 blobs in DB tables:** User-uploaded images/files must go to Supabase Storage with file size and MIME-type limits, storing only the public URL in Postgres.
5. **Safe rendering:** Always sanitize user-controlled strings with `escapeHtml()` and validate external URLs with `isSafeUrl()` before injecting into DOM.

## Workflow
- Keep all source files strictly in **UTF-8**.
- Suggest a Git branch name and a Conventional Commit message (`feat:`, `fix:`, `chore:`, `refactor:`) for every code change.