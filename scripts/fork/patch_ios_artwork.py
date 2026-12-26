#!/usr/bin/env python3
"""Stop the iOS lock screen from showing an earlier song's cover.

Each player has its own Now Playing session, and a session keeps its info
dictionary. Crossfade alternates two players, so the session taking over still
holds the cover of the song it played last, until the new one loads (forever if
it fails). Drop that cover as soon as the session is given another one.

Applied after `pnpm install`, so it does not conflict with upstream's
patches/expo-audio.patch.
"""

import sys
from pathlib import Path

DEFAULT = "node_modules/expo-audio/ios/MediaController.swift"
MARKER = "publishedArtworkUrls"

EDITS = [
    (
        "  private var currentArtworkUrl: URL?\n",
        "  private var currentArtworkUrl: URL?\n"
        "  /// The cover each session's dictionary was last given.\n"
        "  private var publishedArtworkUrls: [ObjectIdentifier: URL] = [:]\n",
    ),
    (
        "    if currentArtworkUrl != artworkUrl {\n",
        "    let centerKey = nowPlayingInfoCenter.map { ObjectIdentifier($0) }\n"
        "    if let centerKey, publishedArtworkUrls[centerKey] != artworkUrl {\n"
        "      info.removeValue(forKey: MPMediaItemPropertyArtwork)\n"
        "      removeAnimatedArtwork(&info)\n"
        "    }\n"
        "\n"
        "    if currentArtworkUrl != artworkUrl {\n",
    ),
    (
        "    if let cachedArtwork {\n",
        "    if let cachedArtwork {\n"
        "      if let centerKey { publishedArtworkUrls[centerKey] = artworkUrl }\n",
    ),
    (
        "      latestNowPlayingInfo[MPMediaItemPropertyArtwork] = still\n",
        "      latestNowPlayingInfo[MPMediaItemPropertyArtwork] = still\n"
        "      self.publishedArtworkUrls[ObjectIdentifier(nowPlayingInfoCenter)] = artworkUrl\n",
    ),
    (
        "      guard let session = self.sessions.removeValue(forKey: key) else { return }\n",
        "      guard let session = self.sessions.removeValue(forKey: key) else { return }\n"
        "      self.publishedArtworkUrls[ObjectIdentifier(session.nowPlayingInfoCenter)] = nil\n",
    ),
]


def main() -> None:
    path = Path(sys.argv[1] if len(sys.argv) > 1 else DEFAULT)
    source = path.read_text()
    if MARKER in source:
        print(f"{path}: already patched")
        return
    for old, new in EDITS:
        if source.count(old) != 1:
            sys.exit(f"{path}: expected exactly one match for {old.strip()!r}")
        source = source.replace(old, new)
    # A new file, so pnpm's hard-linked store copy stays untouched.
    path.unlink()
    path.write_text(source)
    print(f"{path}: patched")


if __name__ == "__main__":
    main()
