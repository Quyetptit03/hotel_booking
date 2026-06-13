# `tools/secret-scanner.py`

A zero-dependency pre-commit hook that blocks accidental secret commits.

## Install (one-time per clone)

```bash
cp tools/secret-scanner.py .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
```

Windows PowerShell equivalent:

```powershell
Copy-Item tools\secret-scanner.py .git\hooks\pre-commit -Force
# No chmod step needed on Windows; git marks it executable via the hook list.
```

## What it catches

- AWS access key IDs (`AKIA...`)
- AWS secret access keys
- GCP API keys
- GitHub personal access tokens (`ghp_...`)
- Slack tokens
- Raw JWTs
- `-----BEGIN PRIVATE KEY-----` blocks
- DB / mail / app passwords set to **literal** values (not `${ENV_VAR}` placeholders)
- Hard-coded `jwt_secret` / `jwt_key` strings

## What it ignores (on purpose)

- `application-*.yml` template placeholders like `${DB_PASSWORD}` or `${JWT_SECRET:default}`
- Files larger than 1 MB is **not** a real concern; this scanner reads whole files but skips binary errors silently.
- The `.env.example` file — it has no real secrets.

## Bypassing (use sparingly)

If you genuinely need to commit a literal value (e.g. a public sample key used in tests):

```bash
git commit --no-verify
```

The bypass is logged by Git in the reflog. Review it in PR reviews.
