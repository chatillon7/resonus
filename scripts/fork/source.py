#!/usr/bin/env python3
"""Writes escalator-source.json (the SideStore source) from the fork's releases.

Reads `gh api repos/<repo>/releases` JSON on stdin; the repo is the argument.
A file of its own, so that upstream's Source.json never conflicts with it.
"""
import json
import sys

repo = sys.argv[1]
versions = []
for release in json.load(sys.stdin):
    tag = release['tag_name']
    if not tag.startswith('esc-') or release['draft'] or release['prerelease']:
        continue
    for asset in release['assets']:
        if asset['name'].endswith('.ipa'):
            versions.append({
                'version': tag.removeprefix('esc-'),
                'date': release['published_at'],
                'size': asset['size'],
                'downloadURL': asset['browser_download_url'],
                'localizedDescription': release['body'] or f'Escalator {tag[4:]}',
                'minOSVersion': '16.4',
            })
versions.sort(key=lambda v: v['date'], reverse=True)

raw = f'https://raw.githubusercontent.com/{repo}/main'
source = {
    'name': 'Escalator',
    'website': f'https://github.com/{repo}',
    'apps': [{
        'name': 'Escalator',
        'bundleIdentifier': 'com.juananzzz.resonus',
        'developerName': repo.split('/')[0],
        'subtitle': 'A fork of Resonus by juananzzz',
        'localizedDescription': 'Resonus with a tab that adds songs from YouTube Music to your own server.',
        'iconURL': f'{raw}/assets/images/icon-ios.png',
        'tintColor': '#86b007',
        'versions': versions,
    }],
}
with open('escalator-source.json', 'w', encoding='utf-8') as out:
    json.dump(source, out, ensure_ascii=False, indent=2)
    out.write('\n')
