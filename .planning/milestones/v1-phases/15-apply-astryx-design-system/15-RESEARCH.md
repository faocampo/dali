# Phase 15 setup research

The [Astryx core guide](https://github.com/meta/astryx/blob/main/packages/core/README.md) (React peers and initialization) and public package manifests require React and React DOM 19 or newer. Match core, CLI and Neutral at 0.7.25 and use StyleX 0.19.2. Keep the CLI in development dependencies. Use the generated guide to configure delivery of styles and tokens.

Dali already uses createRoot and the modern JSX transform. The [React guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) (React 19 migration) identifies TypeScript ref and JSX changes. The existing BlockSuite icon package requests React 18 types and declares React 18 as optional. Verify resolution and canvas rendering without suppressing peer checks globally. Preserve the pinned canvas model.

The [existing design guide](../../../../DESIGN.md) (Dali identity, neutral surfaces and action colors) supplies a reference for the visual decision. The roadmap reserves the look and feel and acceptance of the applied design for the user.

## Theme and scope

The user selected a more expressive, colorful studio style. The installed CLI listed seven themes. Y2K offers the closest match through its periwinkle surfaces, green, pink and yellow accents and locally served Poppins. The CLI lists it as unmaintained, so pin 0.7.25 and keep changes in a derived theme. Follow [Astryx application theming](https://github.com/meta/astryx/blob/main/packages/cli/assets/docs/tree/use-a-theme-in-an-app.doc.mjs) (generated theme module and ordinary inheritance). The existing app uses portals and native canvas controls. Use the root theme and bridge its tokens into existing UI variables while preserving document colors, export and editing geometry.

In a pre-theme browser check, the library header measured 93.5 CSS pixels at a width of 320 in all three engines. The template action wrapped. Keep actions on one row using labeled icons at narrow widths. A separate native pointer check found that Firefox may change the restored viewport between model load and hover. Keep the object hit test and reacquire the current center before the single gesture.
