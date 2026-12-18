---
audit_acknowledged:
  milestone: v1
  at: 2026-12-18
  status: unknown
---

# Workshop templates, mockup controls and connected shapes

## Changes

| Area | Outcome | Local commit |
| --- | --- | --- |
| Templates | Rebuilt the eight existing workshops and added five. The six framework-based workshops appear first. A searchable, responsive gallery uses native previews, an accessible close icon and a single scrollable results list. | `54c904b` |
| Connected shapes | A click on a selected shape’s side arrow reserves the source and permission to create objects before running the native operation. Dragging to another shape reserves both endpoints. Denied reservations leave the board available for a fresh gesture. | `4a69359` |
| Mockups | Added 18 editable controls, browser, phone and tablet containers, and three composed screens. Placement accounts for device bezels. The gallery prioritizes previews for the current selection and filter. | `8cbe471` |

The [workshop and mockup catalog](../../../docs/workshop-and-mockup-catalog.md) lists the controls, describes each framework and links to its source. The Business Model Canvas carries the Strategyzer and license credit inside the editable board.

## Verification

| Check | Observed result |
| --- | --- |
| Workshop insertion and board creation | All 13 built-ins inserted into an authenticated board and persisted after reload. Each insertion added one Undo step. Each workshop also created a new board with clean history. Roadmap text, fill, movement, status and connector edits passed. |
| Templates picker | Fifteen production-browser cases passed across Chromium, Firefox and WebKit. They cover search, previews, new-board creation, visible focus, contrast, responsive sizing, keyboard order and return to the invoking Templates button. Personal revision/deletion handling also passed in Chromium. |
| Native mockups | Thirteen production Chromium cases passed, including clock editing at fitted zoom, device insertion, peer synchronization, reload, component placement and preview retry. Forty-eight focused unit cases checked the catalog and geometry. |
| Side arrows | Reproduced the dropped write on a shared board before the fix. Twenty-one production-browser cases passed across Chromium, Firefox and WebKit. Tests cover four directions, attached endpoints, one-step Undo/Redo, reload, dragging between existing shapes, and real reservation denial followed by a new click. |
| Visual review | Reviewed the desktop and narrow pickers, all 13 workshop previews, and the three composed device screens. The scoped Impeccable detector returned zero findings. |
| Local review | In a separate Google Chrome session, synthetic sign-in opened the running local library, showed all 13 workshop entries and enabled board creation after previewing Business Model Canvas. All 50 catalog entries produced matching local-server and production content digests. |
| Static and client checks | Both TypeScript projects and the production build passed. All 606 client tests passed. |
| Server checks | All 765 server tests passed together on the final run. Earlier runs under concurrent build and browser load saw heartbeat and backup/restore timing failures. The backup suite also passed all 58 cases in isolation at its original timeout. |
