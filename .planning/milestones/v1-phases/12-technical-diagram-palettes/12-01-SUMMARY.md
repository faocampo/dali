---
phase: 12-technical-diagram-palettes
plan: "01"
requirements: [DIAG-01, DIAG-02]
---
# Editable catalog and portability

The catalog contains four families with one worked example each. Native shapes carry their diagram role and the identity of their containing participant, condition or lane. Native arrows carry their endpoint identities, label and line style. Copying a graph remaps internal references to its new objects. Copying a child on its own detaches the external owner reference.

The [catalog checks](../../../../src/diagrams/catalog.test.ts) (inventory and native definitions), [clipboard checks](../../../../tests/diagram-portability.spec.ts) (independent graphs, peer visibility and reopen) and [integrated checks](../../../../tests/technical-diagrams.spec.ts) (template round trips and PNG exports) exercise these representations. The [verification report](12-VERIFICATION.md) records the browser results.
