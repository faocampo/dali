/** Immutable approved inventory, independent from test discovery and runtime evidence. */
export const MOCKUPS_UI_MATRIX = [
  {
    "id": "E1-loading",
    "truth": "Trigger bounds remain stable; busy/expanded state links to accessible pending gallery feedback and prevents duplicate action."
  },
  {
    "id": "E1-error",
    "truth": "Trigger remains usable and named while linked error/recovery surface preserves selected item/search."
  },
  {
    "id": "E1-long-text",
    "truth": "Mockups icon retains accessible name/tooltip; long linked content cannot widen/overflow the toolbar."
  },
  {
    "id": "E2-empty",
    "truth": "Zero results show exact empty copy with search/tabs/close retained."
  },
  {
    "id": "E2-loading",
    "truth": "Gallery/preview geometry stays bounded and pending state is accessible."
  },
  {
    "id": "E2-error",
    "truth": "Gallery displays definite failure versus Check status with preserved source/search."
  },
  {
    "id": "E2-populated",
    "truth": "Active tab contains named preview cards and preserved search value."
  },
  {
    "id": "E2-partial",
    "truth": "Unavailable preview is explicit and incomplete insertion produces no visible/native graph."
  },
  {
    "id": "E2-overflow",
    "truth": "Internal scrolling retains close/search/tab/action reachability at narrow width and browser zoom."
  },
  {
    "id": "E2-zero-one-many",
    "truth": "Exact zero/one/many result cardinality, aligned grid and keyboard reachability."
  },
  {
    "id": "E2-long-text",
    "truth": "Long synthetic names wrap and do not cause horizontal gallery overflow."
  },
  {
    "id": "E3-empty",
    "truth": "Screen search zero state preserves Screens selection and search."
  },
  {
    "id": "E3-loading",
    "truth": "Screen card/large preview reserves bounds while native preview resolves."
  },
  {
    "id": "E3-error",
    "truth": "Screen preview failure exposes retry; insertion failure retains chosen screen/search."
  },
  {
    "id": "E3-populated",
    "truth": "Six named screen choices expose real previews and dimensions."
  },
  {
    "id": "E3-partial",
    "truth": "Missing screen thumbnail is unavailable and cannot be selected as a ready blank preview."
  },
  {
    "id": "E3-overflow",
    "truth": "Screen cards and Insert screen remain reachable at narrow width/zoom."
  },
  {
    "id": "E3-zero-one-many",
    "truth": "Screen search gives exact zero/one/many results with valid keyboard selection."
  },
  {
    "id": "E3-long-text",
    "truth": "Long screen name/dimensions wrap without hiding action or selected preview."
  },
  {
    "id": "E4-empty",
    "truth": "Component search zero state preserves Components selection and explicit destination."
  },
  {
    "id": "E4-loading",
    "truth": "Component previews remain bounded and Add component is protected while pending."
  },
  {
    "id": "E4-error",
    "truth": "Component error/reconciliation preserves chosen source and target intent."
  },
  {
    "id": "E4-populated",
    "truth": "All seven named components expose previews and selected-screen/Canvas target line."
  },
  {
    "id": "E4-partial",
    "truth": "Unavailable component preview is explicit; no partial component or membership appears."
  },
  {
    "id": "E4-overflow",
    "truth": "Component cards, target line and Add component remain reachable under scroll/zoom."
  },
  {
    "id": "E4-zero-one-many",
    "truth": "Component result cardinality/grid/focus remains valid with target indication."
  },
  {
    "id": "E4-long-text",
    "truth": "Component and selected-screen names wrap without clipping destination or action."
  },
  {
    "id": "E5-loading",
    "truth": "Adding to canvas feedback is accessible and repeated submission remains disabled."
  },
  {
    "id": "E5-error",
    "truth": "Distinct definite failure and uncertainty copy/actions retain intent and require explicit recovery."
  },
  {
    "id": "E5-overflow",
    "truth": "Feedback and Check status/retry remain reachable in internally scrolled narrow/zoomed dialog."
  },
  {
    "id": "E5-long-text",
    "truth": "Long target/recovery text wraps within feedback region without clipping controls."
  },
  {
    "id": "E6-empty",
    "truth": "Actual blank native screen remains selectable and accepts a component."
  },
  {
    "id": "E6-loading",
    "truth": "Delayed board initialization blocks native edits and insertion until models/authority are ready."
  },
  {
    "id": "E6-error",
    "truth": "Rejected native insertion/edit leaves truthful error and no partial graph/history change."
  },
  {
    "id": "E6-partial",
    "truth": "Missing or unauthorized content follows existing recovery; screen is never silently replaced by empty content."
  },
  {
    "id": "E6-overflow",
    "truth": "Pan/zoom reaches off-boundary children; screen resize retains child size/offset/membership."
  },
  {
    "id": "E6-long-text",
    "truth": "Long text edits with native wrap/expansion and remains selectable/reachable."
  },
  {
    "id": "E7-empty",
    "truth": "A clean personal Templates gallery and mockup capture use inherited empty-state behavior."
  },
  {
    "id": "E7-loading",
    "truth": "Actual mockup capture/save/insert preview displays inherited loading behavior."
  },
  {
    "id": "E7-error",
    "truth": "Mockup template save/insert failure uses inherited recovery with intent retained."
  },
  {
    "id": "E7-partial",
    "truth": "Missing required content or omitted supported closure uses explicit inherited warning/blocking behavior."
  },
  {
    "id": "E7-long-text",
    "truth": "Long mockup template names remain readable/actionable in capture/detail/list."
  }
] as const;
export type MockupUiId = typeof MOCKUPS_UI_MATRIX[number]['id'];
export const MOCKUP_STEP_PREFIX = 'mockup-row:';
