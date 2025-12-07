# Copilot instructions for this repository

Purpose: A short, practical guide to using GitHub Copilot (or similar AI assistants) when working on the calendar-bot project.

Quick plan
- What I'll add: project context, how to run & test, style & conventions, safe vs unsafe edits, example prompts, sensitive files, commit rules, suggested tests, and troubleshooting.

Checklist
- [x] Project context and entry points
- [x] How to run & test (quick start)
- [x] Code style & conventions
- [x] Safe vs unsafe edits and boundaries
- [x] Example Copilot prompts for common tasks
- [x] Commit message guidance
- [x] Suggested tests and troubleshooting tips

1) Project context
- This repository implements a calendar/ICS bot (Python). Primary package layout: `calbot/` module, CLI entrypoints `calbot.py` and `calbot_test.py`.
- Key modules to know:
  - `calbot/bot.py` — main bot logic and integration points
  - `calbot/ical.py` — ICS parsing and recurrence expansion
  - `calbot/processing.py` — event normalization and business rules
  - `calbot/conf.py` — configuration handling
  - `calbot/commands/` — command handlers for different CLI commands
- Sample and test data live in `test/` (e.g., `test/test.ics`, `test/repeat.ics`).

2) How to run & test (quick start)
- Recommended Python workflow:
  1. Create and activate a venv: `python -m venv .venv && source .venv/bin/activate`
  2. Install dependencies: `pip install -r requirements.txt`
  3. Run CLI help: `python calbot.py --help`
  4. Try a sample run against a test file: `python calbot.py path/to/test/test.ics` (inspect code in `calbot.py` for exact flags).
- Testing: This repo does not include full pytest tests yet. Add `pytest` to `requirements.txt` and create tests under `test/` (see “Suggested tests” below).

3) Code style & conventions
- Language: Python 3.8+ idioms. Prefer type hints for new public functions.
- Formatting: Use Black and isort. Add them to your dev workflow (pre-commit recommended).
- Linting: Use ruff/flake8 for static checks.
- Docstrings: Use short module and function docstrings. Keep functions single-purpose and testable.

4) Safe vs unsafe edits (what Copilot can help with vs avoid automatically applying)
Safe (good to accept or use as draft):
- Small refactors and renames that preserve tests.
- Adding docstrings, comments, and small helper functions.
- Writing unit tests for well-scoped functions.
- Formatting and import fixes (Black/isort adjustments).

Unsafe (do NOT auto-apply without manual review):
- Any change that touches deployment or secrets (see section on sensitive files).
- Large algorithmic changes in `calbot/processing.py` or `calbot/ical.py` without tests.
- Updating `requirements.txt` versions or adding external services without CI verification.
- Changes to `ansible/` roles or templates used for production deploys.

Suggested workflow: let Copilot generate a branch or diffs, review locally, run tests and linters, then open a PR.

5) Common developer prompts (how to ask Copilot for useful outputs)
Examples tailored to this repo (use these exact phrasings or adapt slightly):
- "Implement a `--dry-run` flag in `calbot.py` that prints scheduled events without sending; update `calbot/bot.py` and add a unit test."
- "Find and fix incorrect timezone handling in `calbot/ical.py` for recurring events; include pytest cases using `test/repeat.ics`."
- "Write pytest unit tests for `calbot/processing.py::normalize_event` covering all-day events, timezone-aware datetimes, and missing fields."

When you ask Copilot to change code, include:
- The target module and function names
- A brief explanation of the desired behavior
- Any test files to use or create for verification

6) Boundaries & sensitive files (do not auto-complete or commit secrets)
- Avoid embedding real credentials or secrets into files;
  use environment variables or secret stores instead.
- Sensitive/operational files in this repo:
  - `calbot.cfg` (if created at deploy time) and `calbot.cfg.sample`
  - Any `ansible/group_vars/*`, `ansible/hosts`, or `ansible/roles/*/templates/*` (e.g., `bot.cfg` template)
  - Any inventory or deploy credentials in `ansible/`

Policy: Copilot can suggest edits to templates, but humans must review changes to config templates and deployment playbooks.

7) Commit message guidelines
- Use conventional commits style: `type(scope): short summary`
  - Types: feat, fix, docs, style, refactor, test, chore
- Example: `fix(ical): correct timezone handling for recurring events`
- Include in the body: short rationale and reference to issue/PR when available.

8) Suggested tests to add (high-value, fast wins)
- Unit: recurrence expansion and timezone handling in `calbot/ical.py` using `test/repeat.ics`.
- Unit: normalization behaviors in `calbot/processing.py` for all-day vs timed events.
- Integration: run `calbot.py` against a sample `test/test.ics` with any external calls mocked or stubbed.
- Add `pytest.ini` or `pyproject.toml` for test configuration and add a small CI job later.

9) Short troubleshooting tips
- Dependencies fail to install: activate the venv and reinstall `pip install -r requirements.txt`.
- Parser errors with ICS: reproduce locally with `python -c "from calbot import ical; print(ical.parse('test/test.ics'))"` (adjust for the API found in `calbot/ical.py`).
- Timezone mismatches: prefer timezone-aware datetimes and run tests with TZ set explicitly for reproducibility.
- If Copilot suggests large changes, prefer generating a branch and reviewing via PR with tests.

10) Maintenance & review workflow (brief)
- Require PRs with at least one human review and green CI for non-trivial changes.
- For ansible/deploy or config changes, require explicit ops approval.

Appendix: Example Copilot prompts (copy-paste)
- "Implement a `--dry-run` flag in `calbot.py` that prints scheduled events without sending; update `calbot/bot.py` and add a unit test."
- "Find and fix incorrect timezone handling in `calbot/ical.py` for recurring events; include pytest cases using `test/repeat.ics`."
- "Write pytest unit tests for `calbot/processing.py::normalize_event`, covering all-day events, timezone-aware datetimes, and missing fields."

Requirements coverage
- Project context: Done
- Run & test steps: Done (quick start)
- Style & conventions: Done
- Safe vs unsafe edits: Done
- Example prompts: Done (3 examples)
- Sensitive files and commit policy: Done
- Suggested tests and troubleshooting: Done

If you'd like, I can also:
- Add a small `pytest` scaffold and one example test file for `calbot/ical.py` using `test/repeat.ics`.
- Add a `pyproject.toml` or `pytest` dev deps to `requirements.txt`.

