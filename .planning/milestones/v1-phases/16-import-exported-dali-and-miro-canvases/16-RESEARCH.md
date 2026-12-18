# Import research

The [project decisions](../../../PROJECT.md) (initial migration boundary) specify new private boards and exported Miro reference images. [Miro export guidance](https://help.miro.com/hc/en-us/articles/360017572754-How-to-export-your-board) describes image, PDF and CSV exports. [Miro backup guidance](https://help.miro.com/hc/en-us/articles/360017572774-How-to-save-board-backup) describes RTB backups. Support PNG and JPEG as one movable image. Explain the image route for other formats. Preserve native editable Dalí ZIP imports.

The [copy service](../../../../src/boards/import-local.ts) (staging and reconciliation) already remaps identities and stores blobs. Use a detached native surface with one validated image, preserving the original bytes. Reuse [image checks](../../../../src/canvas/image-input.ts) (decoder and resource limits). Keep current-board authorization separate from account authorization.
