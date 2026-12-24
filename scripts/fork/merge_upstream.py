#!/usr/bin/env python3
"""Merges an upstream release tag into the fork, without committing.

Usage: merge_upstream.py <ref>. Settles only the conflicts that have one right
answer (our artwork, added translation keys, generated files). Anything else
ends with exit code 1 and the reason on stdout.
"""
import json
import subprocess
import sys

OURS = {
    'assets/images/icon.png',
    'assets/images/icon-transparent.png',
    'assets/images/favicon.png',
    'assets/images/android-icon-foreground.png',
    'assets/images/android-icon-monochrome.png',
    'ios-widget/ResonusWidget/widget-icon.png',
    'fastlane/metadata/android/en-US/images/icon.png',
}
# Rebuilt by the workflow afterwards, so either side will do until then.
GENERATED = {'src/lib/settingsIndex.generated.ts', 'docs/TRANSLATION-CONTEXT.md'}


def git(*args, check=True):
    return subprocess.run(['git', *args], check=check, capture_output=True, text=True)


def stage(number, path):
    return json.loads(git('show', f':{number}:{path}').stdout)


def merge_locale(path):
    """Three-way merge by key; False when both sides changed the same key."""
    base, ours, theirs = (stage(n, path) for n in (1, 2, 3))
    merged = {}
    for key in [*theirs, *(k for k in ours if k not in theirs)]:
        b, o, t = base.get(key), ours.get(key), theirs.get(key)
        if o == b:
            value = t
        elif t == b or o == t:
            value = o
        else:
            return False
        if value is not None:
            merged[key] = value
    with open(path, 'w', encoding='utf-8') as out:
        json.dump(merged, out, ensure_ascii=False, indent=2)
        out.write('\n')
    return True


def main(ref):
    result = git('merge', '--no-commit', '--no-ff', ref, check=False)
    conflicts = git('diff', '--name-only', '--diff-filter=U').stdout.split('\n')
    conflicts = [c for c in conflicts if c]
    if result.returncode != 0 and not conflicts:
        print(f'git merge failed:\n{result.stdout}{result.stderr}')
        return 1

    unsolved = []
    for path in conflicts:
        if path in OURS:
            git('checkout', '--ours', '--', path)
        elif path in GENERATED:
            git('checkout', '--theirs', '--', path)
        elif not (path.startswith('src/i18n/locales/') and merge_locale(path)):
            unsolved.append(path)
            continue
        git('add', '--', path)

    if unsolved:
        print('Conflicts that need a person:\n' + '\n'.join(f'- {p}' for p in unsolved))
        return 1

    # GitHub refuses a push from GITHUB_TOKEN that touches a workflow file.
    workflows = git('diff', '--cached', '--name-only', 'HEAD', '--', '.github/workflows').stdout
    if workflows.strip():
        print('Upstream changed workflow files, so this merge has to be pushed by hand:\n' + workflows)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))
