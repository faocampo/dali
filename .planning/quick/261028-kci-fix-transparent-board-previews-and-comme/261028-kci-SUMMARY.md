---
phase: quick-261028-kci
plan: "01"
status: complete
completed: 2026-10-28
---

# Transparent previews and comment drawer verification

Commit: `47c0d78`.

## Preview repair

Board thumbnails inherited the export renderer's opaque white default. A synthetic persisted-PNG regression reproduced empty pixels with alpha 255 instead of 0. Preview capture now explicitly requests transparency and schedules one initial refresh through the existing synchronized, cancellable scheduler. Reopening a writable board refreshes older previews without editing its document. Intentional object fills and ordinary export background settings remain intact.

The actual development library was visually checked: the reported freehand preview now shows the card's dotted background through empty areas. Private board identifiers and screenshots are excluded from repository evidence.

## Comment drawer resolution

The running development backend was an older process without comment routes. A read-only synthetic route probe returned generic route-not-found 404. The current frontend opened the drawer then correctly cleared protected content on that response. Restarting the identified development supervisor with the same persistent storage loaded current routes. On the originally reported board, native Add comment then remained open after settlement, focused the composer, and passed close/reopen. No comments were submitted or canvas content edited.

No additional production drawer changes were required. The existing controller-lifecycle fix and authorization-denial behavior remain intact. Extended tests hold and release history responses, verify consecutive-frame visibility, restore drafts, resize, reload/reselect, retain explicit dismissal after late responses, and clear protected UI on access loss. Opening does not activate collaboration or send comments.

## Validation

| Check | Result |
| --- | --- |
| Preview RED | Empty persisted pixel expected alpha 0, received 255 |
| Focused preview/export/controller/anchor unit tests | 62 passed |
| Development Chromium preview and comment cases | 3 passed |
| Production Chromium | 3 passed |
| Production Firefox | 3 passed |
| Production WebKit | 3 passed |
| Protected library-preview lifecycle | 2 passed |
| Client and server typechecks | Both passed |
| Scoped whitespace review | Passed |

Preview coverage includes transparent gaps and object interiors, intentional fill and brush pixels, rendered card geometry, older-preview refresh, unchanged document content, one settled publication, and zero viewer or retired-scope publications.

An intermediate live-comment test counted the canvas reservation made during pointer selection. The measurement was corrected to start immediately before Add comment, matching the existing opening assertion; no application guard changed. The final gate passed across all four projects.

The library lifecycle gate reused the unchanged production assets from the full browser gate through an ignored configuration importing canonical settings and omitting only the unused development server and repeat build command.

## Scope

Only the two thumbnail production hunks and focused tests were staged. Existing unrelated edits were preserved. Phase 7 comment-composer Undo and remaining human acceptance retain their separate status.
