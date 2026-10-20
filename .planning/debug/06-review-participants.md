---
status: resolved
trigger: Synthetic review windows show no participant avatars or way to follow
updated: 2026-10-20
---

# Missing participants in native review

## Evidence and cause

The human review screenshot showed the Viewer board without the entire
participant control area. The temporary setup created and shared a normal
board, but omitted the collaboration fixture's `live_enabled=1` initialization.
The descriptor returned `liveEnabled: false`, so no live presence runtime was
installed. The prior launcher had checked only that the canvas mounted.

The new descriptor guard reproduced the failure before any readiness claim:
`Review board has live collaboration disabled.` The existing synthetic board
was confirmed by title and identity; its fixture flag changed from 0 to 1.
Content and grants were preserved. No product source change was necessary.

## Correction

`scripts/open-native-review.mjs` now checks each authenticated board descriptor
before navigation, waits for exactly three participants in every account, opens
the participant list and checks both peer Follow buttons are enabled. It reports
readiness only after these observations. Existing windows need a reload to get
the live descriptor; newly opened windows have already loaded it.

The optional `--verify-follow` check additionally clicks Follow, changes the
target's native camera, verifies the follower receives its center, and clicks
Stop following for all three roles. It leaves the verified windows open.

## Verification

- Guard rejects the original non-live board (reproduced).
- Owner, Editor and Viewer each see three participants and two enabled peer
  Follow actions (passed).
- Owner follows Editor, Editor follows Viewer, Viewer follows Owner; camera
  propagation and Stop following pass for all three (passed).
- Native viewport sizing remains enabled.
- Human acceptance remains pending; the reported setup defect is corrected.

Run with `DALI_REVIEW_URL` pointing to an existing local synthetic live board:
`node scripts/open-native-review.mjs --verify-follow`.
