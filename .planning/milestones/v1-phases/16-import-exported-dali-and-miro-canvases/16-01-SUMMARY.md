---
phase: 16-import-exported-dali-and-miro-canvases
plan: "01"
requirements-completed: [IMP-01, IMP-02]
completed: 2026-12-17
---
# Import exported canvases

The library and File → Import board share a [file policy](../../../../src/boards/board-file.ts) (picker types, title and size limits) and [conversion path](../../../../src/boards/import-local.ts) (detached document and existing private-copy staging). Native Dalí ZIP files retain editable content. Exported PNG and JPEG boards become one native image with original bytes. Users can move the image or draw over it. Its individual shapes and text remain embedded.

The import confirmation describes the result. The current board stays open until the user chooses the new one. Invalid images fail decoding before reservation. Unsupported formats such as RTB, PDF and CSV direct the user to image export. No Miro credentials, live board requests, schema changes or new storage are required.

See [verification](16-VERIFICATION.md) (tests and limits).
