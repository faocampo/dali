# Compact sharing refinement

Status: implemented; Phase 9 native acceptance remains pending.

## User-requested changes

- Replaced verbose introduction and repeated account/board metadata with one access sentence.
- Owner uses a single line. Collaborators use compact rows with role selection and named save/remove icon actions.
- Removed repeated role, Active and Access role text. Pending status and error/reconciliation feedback remain available.
- Lists above eight collaborators offer name/email filtering. Owner and unresolved operation rows remain available.
- Existing explicit Save and removal confirmation preserve access semantics. Tooltips identify icon actions and the last acknowledged role.

## Verification

- Both client and server static checks pass; production browser build passes.
- Six targeted Chromium cases pass: grant/revoke, role/link handling, failure reconciliation, row isolation, and 30-collaborator layout/filtering at 1456px and 390px.
- Final CSS-only icon adjustment: both layout cases pass again (2/2).
- Initial run failed four assertions referencing deliberately removed copy/status spans, plus two control-layout assertions. Tests now verify the revised copy and saved-role tooltip, retaining acknowledgment and failure checks. The select height was corrected before the passing run.
- Desktop/mobile screenshots inspected in one initial round and one final confirmation round. No horizontal overflow; ordinary rows remain below 60px in the tested fine-pointer environment. Coarse-pointer controls retain 44px targets.
- Design detector reports only the existing canvas-grid advisory outside this change.
- Both existing local review services were checked and serve the rebuilt sharing bundle.

[Visual review](09-SHARING-REVIEW.html) contains two embedded synthetic captures. This refinement does not close Phase 9 or replace its pending native acceptance.
