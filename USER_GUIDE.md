<!-- generated-by: gsd-doc-writer -->
# Dalí user guide

Dalí is an infinite canvas for collecting and arranging ideas, images, diagrams, and planning material. This guide covers the account-backed boards visible in the current application.

## Sign in and open your boards

1. Open the Dalí address provided by your organization and sign in with its configured identity provider.
2. The **Your boards** page lists boards available to your account. Use **All**, **Mine**, and **Shared with me** to filter the list.
3. Select a board card to open it. Board links take you to the board, but access is checked against your account; having a link does not grant permission.

The local development build has a clearly labeled synthetic sign-in page for trying the app. Those development accounts are for local use and are not real organization accounts. See [SETUP.md](SETUP.md) to start it.

## Create and organize boards

On **Your boards**, enter a name under **Board name** and choose **New board**. A new account board opens after it is created. You can filter boards, refresh the list, rename a board, or duplicate one from its **Actions** menu. A duplicate is a new private board owned by the person who made the copy; the source board is unchanged. The owner can delete a board, which removes that board and its grants for everyone.

To bring an existing board into your account, choose **Import** in the library, select one `.zip` Dalí board archive (up to 32 MB), and choose **Import board**. The import creates a new private board. Choose **Open board** when the import finishes. An archive can be created from an open board using **Main Menu → File → Export board → Editable board file (.bs.zip)**.

## Work on a canvas

The canvas supports common visual planning objects, including text, sticky notes, shapes, connectors, freehand strokes, images, frames, and mind maps. Use the on-canvas toolbar and object menus to add or format items. Drag objects to arrange them and use the selection handles and contextual controls to adjust them.

Open **Main Menu → Help** for the shortcuts shown by the application. The current shortcut hints include:

- Select: `V`; frame: `F`; shape: `S`; connector: `C`; freehand: `P`.
- Hold Space to pan, or choose the Hand tool.
- `Ctrl+0` resets zoom; `Ctrl+1` fits selected objects. Command also works on Mac.
- In a mind map, `Tab` adds a child and `Enter` adds a sibling (or a child for the root). Double-click a node to edit it; `Escape` finishes editing.

Use **Main Menu → View → Fit to screen** to fit the canvas in view, or **Reset zoom to 100%** to return to normal scale. The **Layers** menu is available to people with write access.

## Templates and mockups

Open **Templates → Browse templates** for workshop boards, or **Mockups** for device frames, example screens and individual controls. The [workshop and mockup catalog](docs/workshop-and-mockup-catalog.md) lists the exercises, their source frameworks and the added web and mobile controls.

## Schedule work

1. Choose **Gantt chart** on the canvas toolbar to start a schedule. To reuse an example, choose **Templates → Browse templates** and search for **Gantt chart**.
2. Choose **Add task**, enter a name, set **Start** and **End**, pick a color and choose **Save task**. The chart counts both dates and weekends. June 3 through June 5 spans three days. Everyone sees the same saved dates.
3. Scroll horizontally or focus the timeline and use the arrow keys. **Today** jumps to your local date. Drag the middle of a bar to move the task or either end to change its duration. Select the task name to edit the fields or remove the task.
4. Close the editor to move the chart as one object. Double-click a chart to reopen it. To keep separate schedules on the same board, choose **New chart** in the editor.

Viewers can navigate dates. Editors take turns saving changes to the same chart. If a teammate changes the task you have open, copy any text you want to keep before choosing **Reload task**. When a chart insertion is awaiting confirmation, choose **Check status** to check the original request.

## Share a board and collaborate

Only a board's owner can manage its access. Choose **Share board** from the board card's **Actions** menu or the board header. Find an internal member, or enter their internal email address, choose **Viewer** or **Editor**, and select **Grant access**. The owner can later change the role with **Save access** or revoke it with **Remove access**.

If a grant is created by email before that person signs in, it appears as pending. It becomes usable only after the person signs in with an eligible verified internal account. The owner can copy the board link from the Share board dialog; each recipient still needs their own grant.

| Access | What the person can do |
| --- | --- |
| Owner | Edit the board and manage access, rename, duplicate, export, and delete it. |
| Editor | Edit, rename, duplicate, and export the board. Only the owner manages grants and deletes the shared board. |
| Viewer | Open and navigate the board and export a PNG or PDF. Editing, importing, and editable-board export are unavailable. |

Board permissions are separate from an account's system role. A person with a system-wide Viewer role can continue to own and manage a board they already own, while their other board access remains read-only. The account menu shows the effective board role. See [COLLABORATION.md](docs/COLLABORATION.md) for practical collaboration recommendations.

## Connect an editing agent

1. On a board with live collaboration, open your avatar menu and choose **Agent access**. The owner selects **Enable agents**. This option appears when an operator has registered a client.
2. Copy the MCP server URL into that client. Sign in to Dalí, check the client name and callback origin, choose a board you can edit, and select **Allow access**. Each owner or editor authorizes their own connection. Only connect a client you trust with the board's text.
3. The agent can read editable text, structure, layout and styles. It can draw shapes, text, decision flows, connectors and mind maps, then revise labels, fills and positions. Image bytes, comments, votes, member lists and private templates stay outside the connection.
4. Select the agent in the header to see who connected it. The authorizing session can use **Undo change** for its latest batch while the board revision still matches. If a shape is busy, the agent should wait for the other editor and read the board again.
5. **Review deletion** lists each affected object and attached link. Approve or decline from the same signed-in session. If the board changed, decline and request a fresh preview.
6. Choose **Disconnect** for one agent. The owner can use **Disable agents** to disconnect all agents on that board. Access lasts at most one hour and ends sooner at sign-out, loss of editing rights or server restart. Restart also clears board opt-in. Saved edits remain on the board.

## Save, recover, and export

The board header shows save status. Select the status to open save details, retry a failed save, or download a recovery copy when offered. Keep the board tab open while a save or recovery action is unresolved. If your session expires, editing pauses while Dalí preserves pending changes; sign in again with the same account to continue. A different account cannot replay those changes.

For an image or document, choose **Main Menu → File → Export board** and select **PNG image** or **PDF document**. You can export the visible area, all board content, a prior selection, or a selected frame where that area is available. PNG export supports a transparent background and resolution choices. PDF export uses A4 landscape pages at a consistent scale. The browser downloads the resulting file.

For an editable copy with referenced images, select **Editable board file (.bs.zip)**. Viewers can export PNG and PDF, but editable-board export requires write access. To restore an editable archive later, use **Import** from the library.

## Sign out

Open the account menu and select **Sign out of Dalí**. Dalí secures pending changes before ending its own session. The identity provider may retain its separate sign-in session, so signing in again can continue through the provider without asking for credentials.

## Current scope

Dalí's collaboration and account boards use the configured application service. The local synthetic identity provider is intended for development; an operator must configure and accept an external OIDC provider before inviting real users. See [SETUP.md](SETUP.md) and [docs/access-acceptance.md](docs/access-acceptance.md) for the deployment and identity boundary. This guide describes controls available in the current UI.

## More information

- [README.md](README.md) — project overview and local quick start.
- [docs/TECH_STACK.md](docs/TECH_STACK.md) — technology choices and application structure.
- [docs/COLLABORATION.md](docs/COLLABORATION.md) — collaboration recommendations.
- [SETUP.md](SETUP.md) — local development and private-cloud setup.

## Vote on selected cards

As an Owner or Editor, select sticky notes, shapes with text or individual mind-map topics, then open **Voting**. Review the selected cards, explicitly invite participants and set their allowances (default 5; 1–99 per person). Invitees choose **Join voting** before using their votes. You can place multiple votes on a card, remove votes while voting is active, or leave some votes unspent.

Your ballot is private during voting. The panel shows your confirmed votes and remaining allowance; facilitators and observers cannot see other participants' ballots or live totals. If an action is unconfirmed, use **Check status** to resolve that original action. A card deleted during voting returns its votes. If Undo restores the card, cast any desired votes again.

An Owner or Editor can choose **End voting** and confirm **End and show results** to reveal aggregate rankings. **Cancel voting** discards the ballots without results. Continue editing and discussing the canvas afterward. The panel shows the latest session; starting another session requires a deliberate new setup. Completed aggregate records and minimal action receipts remain for the lifetime of the board, while ending or canceling removes personal ballots from the current database.

## Take canvas copies without voting

Duplicating a board, exporting/importing an editable board file, downloading a recovery copy or creating a private recovery fork carries canvas content and its supported images without voting sessions, invitations, ballots, pending voting actions, receipts or results. The copy starts with idle voting and the source board keeps its own session. Ordinary copies omit comment threads; recovery files and forks can carry captured comments according to their recovery information.

Full operator backups preserve the voting state present when they were made. Ending or canceling voting does not erase personal ballots from those older backups. See [operations documentation](docs/operations.md) (operator backup, restore and retention guidance).
