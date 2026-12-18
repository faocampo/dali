---
phase: 08-shared-timer
plan: "05"
status: complete
requirements: [TIMER-01]
decisions: [D-10, D-11, D-12]
completed: 2026-11-05
---

# Confirmed completion and individual sound

A connected, observed running-to-expired transition produces one completion identity, a 650ms highlight and persistent Time’s up state. Reduced motion suppresses animation. Local zero, Stop, late join, reload and reconnect do not replay completion. Receipt reconciliation validates acknowledgement and waits for current state; an old receipt cannot synthesize a running-to-expired cue.

Completion sound defaults off and is saved per account in this browser. A deliberate action creates/resumes audio; refused activation leaves the preference off with a useful explanation. A saved preference in a new tab offers explicit audio activation. Board/account lifetime changes dispose audio. State announcements contain transitions, never the numerical tick.

## Verification

- Initial client RED: 1 failed / 12 passed (missing completion identity). Supplemental receipt regression also failed before correction.
- Final client timer suite: 14/14 passed.
- Initial browser RED: both sound cases failed on missing controls.
- Production Chromium UI suite: 3/3 passed (35.7 seconds overall), including the responsive/fullscreen case, individual default-off sound, one cue per restart identity, Viewer read-only preference, late-join suppression, reduced-motion CSS and refused audio activation.
- Full client suite before the final receipt regression: 414/414 passed; final full run remains in Plan 08-06.
- Both TypeScript checks and whitespace validation passed.

Browser audio checks use a controlled AudioContext to observe invocation and refusal. They do not establish audible native output. Implementation follows MDN Web Audio best practices (https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices). Final cross-engine, wider regression, visual audit and native review remain open.
