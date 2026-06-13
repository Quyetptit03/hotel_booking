#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
pre-commit secret scanner for the hotel-booking backend.

Usage (as a git hook):
    cp tools/secret-scanner.py .git/hooks/pre-commit
    chmod +x .git/hooks/pre-commit

Windows: the shebang above is fine for git-for-windows mingw shells. If
your `python` is the Microsoft Store stub, install Python from python.org
or set the GIT_PYTHON environment variable to a real interpreter path.

The hook:
  1. Lists staged files (added / modified / renamed content).
  2. Greps each staged file's *working-copy* content for hard-coded secrets.
  3. If anything matches, blocks the commit with a non-zero exit.

This is a defence-in-depth layer. It does NOT replace rotating leaked
credentials. If this hook fires, treat the secret as compromised.
"""
from __future__ import annotations

import os
import re
import subprocess
import sys
from pathlib import Path

# Allow operators to point at a specific Python binary.
PYTHON_BIN = os.environ.get("GIT_PYTHON", "python")

# Patterns tuned for this project. Keep them anchored to value-position
# (e.g. after `password:` or `secret:`) so we don't false-positive on
# package names like "spring-security-crypto".
PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("AWS access key",   re.compile(r"AKIA[0-9A-Z]{16}")),
    ("AWS secret key",   re.compile(r"(?i)aws(.{0,20})?(secret|sk)[^A-Za-z0-9]+[A-Za-z0-9/+=]{40}")),
    ("GCP API key",      re.compile(r"AIza[0-9A-Za-z\-_]{35}")),
    ("GitHub token",     re.compile(r"ghp_[A-Za-z0-9]{36}")),
    ("Slack token",      re.compile(r"xox[abp]-[A-Za-z0-9-]{10,}")),
    ("Generic JWT",      re.compile(r"eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}")),
    ("Private key",      re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----")),
    # Allow ${...} placeholders; flag literals. We keep this conservative so
    # we don't false-positive on package names like "password-reset".
    ("DB password",      re.compile(
        r"(?ix)"
        r"(?:password|passwd|pwd)"
        r"\s*[:=]\s*"
        r"['\"]?"
        r"(?!\s*\$\{)"
        r"[A-Za-z0-9!@#\$%\^&\*\-_=+]{6,}"
    )),
    # Flag raw 16+ char secrets. The placeholder base64 lives behind ${...}
    # and is preceded by an explicit comment, so it won't match this form.
    ("JWT secret",       re.compile(
        r"(?ix)"
        r"(?:jwt[_-]?secret|jwt[_-]?key)"
        r"\s*[:=]\s*"
        r"['\"]?"
        r"(?!\s*\$\{)"
        r"[A-Za-z0-9+/_=-]{16,}"
    )),
]


def get_staged_files() -> list[Path]:
    try:
        out = subprocess.check_output(
            ["git", "diff", "--cached", "--name-only", "--diff-filter=ACMR"],
            stderr=subprocess.STDOUT,
            text=True,
        )
    except subprocess.CalledProcessError as exc:
        print(f"[pre-commit] could not list staged files: {exc.output}", file=sys.stderr)
        return []
    return [Path(p) for p in out.splitlines() if p.strip()]


def main() -> int:
    staged = get_staged_files()
    if not staged:
        return 0

    findings: list[tuple[str, int, str, str]] = []
    repo_root = Path(subprocess.check_output(["git", "rev-parse", "--show-toplevel"], text=True).strip())

    for rel in staged:
        full = repo_root / rel
        if not full.is_file():
            continue
        try:
            text = full.read_text(encoding="utf-8", errors="ignore")
        except OSError:
            continue
        for label, pat in PATTERNS:
            for m in pat.finditer(text):
                line_no = text.count("\n", 0, m.start()) + 1
                findings.append((str(rel), line_no, label, m.group(0)))

    if not findings:
        return 0

    print("\n[pre-commit] ABORT: possible secrets detected in staged files:", file=sys.stderr)
    print("-" * 72, file=sys.stderr)
    for rel, line_no, label, snippet in findings:
        redacted = snippet if len(snippet) <= 12 else snippet[:6] + "..." + snippet[-4:]
        print(f"  {rel}:{line_no}  [{label}]  {redacted}", file=sys.stderr)
    print("-" * 72, file=sys.stderr)
    print(
        "\nIf you INTEND to commit a literal secret (you almost never do):\n"
        "  1. Move the value to .env, then re-stage.\n"
        "  2. Or pass --no-verify to bypass (audit-trail: this commit is exempted).",
        file=sys.stderr,
    )
    return 1


if __name__ == "__main__":
    sys.exit(main())
