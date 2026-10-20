---
status: resolved
candidate: a1df6ed
phase: 06-follow-me
reported: 2026-10-20
---

# Native collaboration review refinements

## Requested behavior

The user reported overly strong shape snapping and presenter edits that did not reach viewers. They also requested consistent presentation styling, an eye badge on the followed avatar, a follower count on their own avatar, and one header avatar per person with names in tooltips. User-supplied recordings and screenshots were inspected locally; they are not repository artifacts.

## Diagnosis and changes

- Native alignment used an eight-pixel window around multiple edges and centers. At small canvas scales those capture areas cover much of a shape. The instance-scoped adapter limits each correction to four CSS pixels, accounting for canvas zoom and outer scale. Alt/Option bypasses snapping. Rejected corrections clear their guides while preserving the moving-element exclusion set; native resizing is unchanged.
- Fullscreen entry inhibited document writes for both presenters and joined participants. The native drag could still appear locally, while no editing reservation or acknowledged write reached the server. Admission still finishes pending edits; after successful admission, authorized presenters resume normal reservation and save handling. Joined participants retain viewing mode. Existing access revocation and cancellation checks remain active.
- The participant strip omits the current account, which retains one account avatar. A selected peer carries an eye badge and toggles Follow off when activated again. Stop keeps the viewport and returns focus to that avatar. If presence cannot be listed, a last-known followed avatar preserves the Stop action.
- Follower counts aggregate people across tabs and follow chains. Disconnected or absent targets do not contribute. The same count is available on the presenter avatar in fullscreen.
- Present, Join, Stop and Leave use the existing icon family, violet palette, compact spacing and existing floating-surface shadow. Persistent following text is replaced by hover/keyboard tooltips and assistive announcements. Tooltip placement is bounded to the viewport. Rejoining retains the presenter's name and initials.

The context and UI contract amendments record these user-authorized changes to D-04 and D-10. Editing tool rails remain hidden during presentation.

## Verification history

The initial focused browser tests reproduced snapping displacement beyond the chosen four-pixel limit and the missing presenter reservation. After the fixes, native pointer dragging passed at 20%, 100% and 200% canvas zoom, including Alt/Option. Presenter edits reached the audience, survived reload, and camera panning propagated.

The first full scoped browser run exposed focus and tooltip assertions associated with the replaced banner. The next Chromium run passed 47 cases; one remaining assertion expected focus to return to the People button. That assertion now checks the avatar used to stop Follow. Screenshot review found narrow tooltip clipping and a presenter-name fallback after repeated Join; both were corrected.

The cross-browser pass retained one Firefox tooltip-test failure: the Tab/Shift+Tab sequence did not retain the intended avatar focus under that platform's navigation behavior. The final test separately checks explicit avatar focus, accessible tooltip description, and hover display. This does not claim native assistive-technology speech validation.

## Final results — candidate `a1df6ed`

- Both client and server static checks pass; production build passes.
- 35 focused unit tests pass, covering follow state, presentation admission/cancellation, mutation authority and unique-person follower counting.
- Chromium has passing evidence for all 49 scoped scenarios: 47 passes in the full 48-case run, the corrected avatar-focus case in the focused rerun, and the additional editing-while-following regression.
- Each of Chromium, Firefox and WebKit has passing evidence for 10 distinct focused cases: four new native-review regressions, populated/loading avatar controls, invitation/fullscreen overflow, and invitation/fullscreen long names. The final nine-case confirmation passes across all three engines, including the corrected Firefox tooltip test.
- Screenshot inspection covered desktop and 390px headers, eye/count badges, presenter controls, joined-view controls, and viewport-bounded tooltips. Automated layout checks also cover 320/390/640/1280px ordinary surfaces and report actual fullscreen dimensions.
- The manual design detector reported no findings on the changed header surfaces; the new tooltip component's design hook also reported no deterministic issues.

[collaboration-review.spec.ts](../../tests/collaboration-review.spec.ts) (dragging, live presenter edits, simultaneous editing/following and avatar regressions) contains the new browser coverage. [participant-view.test.ts](../../src/header/participant-view.test.ts) (tab deduplication, chains, stale targets and cycles) contains follower-count coverage.

Verification used the working tree with pre-existing test-fixture and documentation edits preserved. Those edits are excluded from this fix commit. Generated evidence and user recordings remain outside publishable changes. Browser automation does not establish physical-device input, native assistive speech, or whole-phase human acceptance. Phase 6's broader native-human acceptance remains open.
