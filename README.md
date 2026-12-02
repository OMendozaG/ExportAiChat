# Chat Export AI

Chat Export AI is a browser extension that exports AI chat conversations into clean local files.

Current supported providers:
- ChatGPT (`https://chatgpt.com/*`)
- Claude (`https://claude.ai/*`)
- Gemini (`https://gemini.google.com/*`)
- Gemini Google / Google Search AI Mode (`https://www.google.com/search?...`), as a separate integration
- DeepSeek (`https://chat.deepseek.com/*`)
- Grok (`https://grok.com/*`)

## What It Does

The extension detects when you are inside a supported chat page and lets you export the current conversation as:
- `.TXT`
- `.HTML`
- `.MHT`
- `.PDF`

The TXT export is designed as a readable chat log:
- `<Human> message...`
- `<ChatGPT> message...`

## Install In Chrome (ZIP)

1. Download the [v0.1.47 extension ZIP](https://github.com/OMendozaG/ExportAiChat/releases/download/v0.1.47/ExportAiChat-v0.1.47.zip) or this repository as a `.zip` from GitHub.
2. Extract it to a local folder.
3. Open `chrome://extensions`.
4. Enable **Developer mode**.
5. Click **Load unpacked**.
6. Select the extracted project folder.

## Release 0.1.47

- Adds Gemini Google / Google Search AI Mode as an independent provider on `https://www.google.com/search?...`, with its own Settings integration toggle and top-row export button.
- Preserves ordered prompts and answers, uploaded-file names, rich answer formatting and optional web references in Google AI Mode exports.
- Includes the updated ChatGPT parser for redesigned regular and project chats, citation controls and reverse-scrolling history loading.

After installing an update, reload the extension and open chat tabs to activate the new adapters.

## Main Features

- Modular provider architecture for adding more LLM websites later
- Export formats for text, web archive, printable HTML, and PDF
- `Multi` export button (enabled by default) to export one or more configured formats in one click
- Persistent settings stored locally in the browser
- Configurable visible names for the human and the AI
- Configurable TXT-only text handling for markdown, quotes, separators, and multiline output
- Dedicated TXT export settings, including per-role message header templates
- Optional metadata export
- Optional export title header (Chat Name) above metadata/messages
- Optional reasoning text export when the provider exposes visible thinking/reasoning content
- Optional thinking time export when the provider exposes it (default off)
- Optional message date and time export when the provider exposes it in the page
- Optional message ids starting at 1 across TXT, HTML, and PDF exports
- Optional metadata for provider/chat summary and conversation start, end, and duration when message dates are available
- Optional user attachment file names and assistant attachment/URL references in exports
- ChatGPT user file tiles and assistant inline file/reference chips are extracted explicitly instead of relying only on sanitized rich text
- ChatGPT attachment tile detection, including attachment-only user turns
- Broader ChatGPT thinking/reasoning block detection, including localized labels and timing extraction
- ChatGPT thought blocks are now detected structurally from assistant turn DOM (pre-message block in `agent-turn`) and stripped from assistant body text before sanitize
- ChatGPT extraction now supports modern `conversation-turn` sections, including assistant image-only turns
- ChatGPT also supports the redesigned `data-turn-key` chat layout on regular and project conversation URLs (`/g/.../c/...`), separating Human and AI messages within each paired turn and preserving rich answer text
- ChatGPT reads the current sidebar chat name and project label in the redesigned layout, and respects the assistant web-link toggle for its new citation chips and source cards (without exporting decorative favicons)
- ChatGPT history loading handles both normal scroll containers and the reverse-scrolling container used by the redesigned chat layout
- ChatGPT now preserves user turns even when they are attachment-only (and attachment names are hidden) or rendered in alternate user DOM wrappers, reducing dropped Human entries
- ChatGPT user extraction now runs a dedicated user-node pass before section extraction, preserving consecutive Human messages even when ChatGPT interleaves empty assistant placeholders or nests user nodes under a non-user turn section
- Virtualized hydration now uses the same cycle across ChatGPT, Claude, Gemini, Grok, and DeepSeek: scroll to top, move down in 1700px immediate steps (0.5s between steps), wait 2s, move to top and wait 2s, force top every 1s until confirmed, then force bottom every 1s until confirmed
- Multi export now performs a single hydration pass per click and reuses that hydrated snapshot across selected formats (while each new export click still rehydrates again)
- If a provider cannot reach top before hydration timeout, export is canceled and an explicit user-facing alert is shown
- ChatGPT turn deduplication now uses stable turn ids (not message ids), preventing dropped/imbalanced turns on edited or regenerated branches
- ChatGPT turn merge/dedup now keys by `turnId + role` when stable ids exist, and falls back to role-aware content fingerprints when ids are synthetic or missing
- After top confirmation, hydration moves back to the conversation bottom before export continues
- Hydration no longer restores the previous scroll position; after stabilization it stays at bottom for export
- Thinking labels now export inline under the AI message header using a unified format: `(Thought: <duration>)` or `(Thought: <duration> - <thinking text>)`
- When only reasoning payload is exported (without duration), exports format it as `(Thought: <thinking text>)`
- Attachment references are grouped as `(Attached: [File 1], [File 2], ...)` and rendered consistently across TXT, HTML, MHT, and PDF
- In HTML/MHT/PDF, Human attachment lines keep the `(Attached: ...)` prefix and render each file as a gray chip
- Long attachment lines in HTML/MHT/PDF now wrap naturally instead of forcing a single line
- Human message line breaks are now preserved in HTML/MHT/PDF when providers expose them as literal newline text (for example ChatGPT `whitespace-pre-wrap` bubbles)
- In HTML/MHT/PDF, assistant reference lines (attachments and links) now render as compact gray chips without the `(Attached: ...)` text prefix
- ChatGPT inline assistant reference chips embedded inside body text are now preserved as inline gray chips (instead of plain bracket text)
- Attachment descriptors that include URLs (for example `File.pdf - https://...`) are normalized as attachments so they do not disappear from exports
- Reasoning text and thinking-time exports are now independent toggles, so each can be exported alone or together
- Thought notes no longer emit generic placeholders when reasoning/time data is missing for a message
- Thinking-label normalization in post-processing no longer depends on provider-global helpers, avoiding runtime export failures in TXT/HTML/PDF/MHT
- TXT thinking notes now always end with a line break and keep a blank line before the message body/attachments
- TXT thinking notes are normalized as `(...)` without role prefix
- TXT first-line indentation now follows the TXT indentation style with a dedicated toggle (`Apply indentation style to the first content line`, default on)
- TXT includes a dedicated toggle to trim leading spaces/newlines when the first message is Human (default on). If a conversation starts with AI, the following Human header keeps its line breaks so the speakers stay separated.
- TXT exports no longer print the chat title line at the top
- TXT adds a `[Content]` header after `[Metadata]` when metadata is present, with two line breaks before the first message block
- TXT `clean` mode now strips markdown syntax tokens from message/thinking text (`##`, `**`, links, fences, inline code) so plain TXT stays markdown-free
- DeepSeek thinking-only blocks no longer duplicate into separate assistant reply messages
- MHT and PDF exports now inline chat images as data URLs when possible, so generated-image replies are preserved more reliably
- ChatGPT extraction now prefers section-level turns over nested legacy placeholders so image-only assistant replies are not dropped
- ChatGPT button-based assistant references are now limited to file/url-like labels so generic UI action text is not exported across locales
- ChatGPT now strips inline citation/web pills from assistant body HTML when `Show assistant web links` is disabled, including labels like `arXiv+1`
- ChatGPT now preserves internal document chips/references (for example `39. Define perfecto (GPT)`) as attachment references even when `Show assistant web links` is disabled
- MHT export now forces rich media extraction for the current export and companion MHT generation, improving generated-image preservation
- Claude extraction for user/assistant turns, title, model, and share-anchor integration
- Gemini extraction for user/assistant turns, title, mode/model label, share-anchor integration, and uploaded-file labels
- Gemini Google exports Google Search AI Mode conversations with ordered Human/AI messages, uploaded-file names, rich answers and optional web references. Ordinary search results remain inactive. The selected history conversation name stays separate from the browser title, and live exports can include the current URL through the shared Chat URL metadata toggle.
- Gemini Google has its own integration checkbox (enabled by default); its inline `Export To...` action sits in Google's top history/new-search row. Existing Gemini settings and URLs remain independent.
- DeepSeek extraction for user/assistant turns plus visible thinking duration labels from current DOM logs
- DeepSeek now extracts user attachment references (including attachment-only user turns), so human `(Attached: ...)` lines are preserved in exports
- DeepSeek attachment extraction now filters metadata-only labels (for example `PDF 338.37KB` or `TXT 44.03KB`) so size/format rows are not exported as extra attachments
- DeepSeek export now strips decorative inline SVG icons from message sanitization to avoid repeated `[SVG: non-textual content]` noise
- DeepSeek now strips inline web anchors/citation links from assistant and thinking HTML when `Show assistant web links` is disabled (default `false`)
- DeepSeek now includes a relaxed fallback extraction pass when strict role heuristics return zero messages, preventing empty exports on recent DOM variants
- DeepSeek inline header integration now places `Export To...` before Share, with non-wrapping row detection and icon-anchor styling fallback so it stays in the same header action row
- DeepSeek inline button styling includes a compact, borderless mode with provider-specific spacing to avoid overlap with header share controls
- ChatGPT inline button styling now keeps a transparent, borderless appearance to blend with the native header actions
- Gemini inline button styling now applies a 30% smaller label size for better header fit
- Grok extraction for user/assistant turns, visible thinking duration labels, and user file chip labels
- Grok's current UI is supported in regular chats and project conversations (`/project/<project-id>?chat=<chat-id>`), using stable message markers instead of generated CSS classes. Exports preserve prompt line breaks and answer formatting while excluding speaker headings and message controls. The inline `Export To...` button sits beside the conversation actions menu; older Share headers remain supported.
- Grok exports retain messages throughout the history scroll, including early Human turns that its virtual renderer unmounts before the export finishes. Message keys and row positions preserve conversation order without merging repeated prompts; scrolling uses overlapping viewports to avoid skipping short turns.
- Configurable AI/Human border colors for HTML, PDF, and MHT exports
- Exported rich media now stays inside message containers with proportional scaling (no overflow/deformation) in HTML, MHT, and PDF
- Configurable file naming templates
- Persistent filename counters (`TotalCount`, `DayCount`, `ChatNameCount`) with configurable values and mapping view
- Editable `ChatNameCount` associations with inline id, provider, and chat-name editing, plus single delete and clear-all reset
- Auto-save overwrite vs add-count conflict policy
- Optional inline `EXPORT...` action per provider in supported headers
- Provider and resolved file name preview in the popup summary card
- Popup format buttons stay centered as a group when some formats are hidden
- Shared raised button component across popup, settings, and inline export menu
- Unified download icon sizing across popup and inline export menus
- Download format icons sized consistently at 20px
- Button-level export feedback with loading and success states
- Shared export buttons keep spinner and success check centered and visible in both the popup and the inline page menu
- Inline header integration now swaps the `Export To...` label for a centered in-button spinner during export across all providers
- Inline `Export To...` keeps a fixed button width while loading so the spinner stays centered and the button width does not jump
- Inline export menu refresh is now serialized and interaction-aware to avoid missed first clicks during heavy host DOM updates
- Inline integrated export entry point now stays clickable as soon as it is mounted (it no longer waits on transient live message counters)
- Inline export interactions now apply a short refresh lock so host DOM mutations do not steal the first integrated click
- Inline refresh now defers export-button reordering while the user is interacting, reducing missed clicks on the integrated menu
- Settings `Backup` tab can export/import JSON overrides (only manually changed keys are exported)
- Per-format success state stays visible after export and resets to download when the conversation gets new messages
- Drag-and-drop export button order in Settings is shared by both popup and inline integrated export menus
- Refined line-art robot export icon with transparent background assets
- Unicode-friendly file naming and an empty default TXT separator
- Higher-contrast export button labels for better readability
- Defensive settings fallback when a shared script runs without extension storage APIs
- Guarded runtime/storage listeners and caught inline refresh failures to avoid uncaught extension-context errors
- PDF rendering now runs through Chrome print (`Page.printToPDF`) in a hidden extension render tab and prints the same HTML template used by `.HTML` export
- PDF download uses direct base64 data URLs from the background worker to avoid blob URL lifecycle failures
- PDF exports warm up and reuse the hidden renderer tab between close exports (queued + reused) to reduce latency
- PDF layout now keeps printable page margins and constrains chat content to ~80% page width (centered) to avoid edge-to-edge blocks
- PDF output now keeps styled HTML look while preserving selectable/searchable text (browser print engine)
- Reset defaults now asks for confirmation before overwriting the current settings
- Shared Chrome API helpers no longer throw path-based missing-API errors
- Current builds load a dedicated `extension-bridge.js` wrapper for Chrome APIs, while the legacy helper path is kept as a harmless shim for stale tabs
- Both the active bridge and the legacy helper path now resolve safe fallbacks instead of surfacing uncaught missing-API errors
- Local-first export flow with no server-side processing

## Export Options

### TXT
Best for logs, archives, search, and plain-text workflows.

### HTML
Best for preserving readable structure and formatting in a browser.

### MHT
Best for keeping a single-file web archive copy.

### PDF
Best for sharing, printing, and long-form archiving.

## Settings

The settings page supports:
- Human display name
- AI display name by provider name or custom name
- Markdown or clean text formatting (TXT only)
- In TXT `clean` mode, markdown syntax markers are removed from message/thinking body text
- Quote and divider style (TXT only)
- Dedicated TXT section with message indentation style (default `Indent with tab`)
- TXT option to apply indentation style to the first content line (default on)
- Editable TXT message separator
- Editable TXT per-role message header templates for Human and AI messages
- TXT option to trim leading spaces/newlines when the conversation starts with a Human message (default on)
- TXT template placeholders: `<HumanName>`, `<AiName>`
- TXT header placeholders resolve Human/AI names from the General tab settings
- Default TXT headers use `<<HumanName>>:` and `<<AiName>>:` with the same surrounding line breaks
- TXT first content line follows indentation style: tab, repeated speaker name, or no prefix (configurable), with optional legacy speaker-prefix behavior by disabling first-line indentation style
- Dedicated HTML/PDF/MHT appearance section with AI and Human border colors (default AI blue, Human orange)
- Visible export format toggles are configured in the General tab
- `Multi` export target toggles (`.PDF`, `.MHT`, `.HTML`, `.TXT`) with at least one required target
- Default `Multi` targets: `.PDF` off, `.MHT` off, `.HTML` on, `.TXT` on
- Drag-and-drop export button ordering for popup and inline integrated menus
- Media handling rules
- Metadata toggles
- Export title toggle (default on) that prints `Chat Name` as the first line/header
- TXT export ignores the title header toggle and starts directly with metadata or content
- Separate metadata toggles for provider, chat name, and message summary
- `Provider` metadata disabled by default
- `PC/User` metadata disabled by default
- `Window Title` metadata disabled by default
- `Chat Folder` metadata and `Chat Name` metadata are independent toggles (`Chat Folder` default off, `Chat Name` default on)
- Metadata `Date` includes date and time in system locale format with full year
- Conversation timeline labels follow the browser/system locale short date format
- Global metadata toggle to remove the entire metadata section from all export formats
- Metadata field toggles are visually grouped/indented under the global metadata toggle in Settings
- Popup provider/chat/message summary with total messages and H/AI counts
- Message time export toggle
- Message id export toggle
- Conversation start, end, and duration metadata toggles when message dates exist
- Separate reasoning text toggle (default on)
- Separate thinking time toggle (default off)
- User attachment and assistant reference toggles split into:
- assistant references to user attachments (default on)
- assistant-generated file attachments (default on)
- assistant web links (default off)
- Separate Chat Name summary path from Chat Title extraction
- Visible export format toggles
- Auto naming toggle and file name template
- Dedicated `Counters` tab to configure counter values and inspect `ChatNameCount` associations
- `Counters` tab supports editing each `ChatNameCount` id directly (unique ids only) and deleting rows
- `Counters` tab also supports editing provider and chat name directly in each association row
- `Counters` tab supports clearing all `ChatNameCount` associations with confirmation
- New `ChatNameCount` ids are always assigned from the current highest id + 1
- `Backup` tab exports only manual overrides to JSON and imports overrides from JSON (missing keys fall back to defaults)
- Only manually changed settings are pinned; untouched fields keep following new version defaults after updates
- Default-valued overrides are auto-pruned from storage so reverted fields follow future default updates again
- Settings auto-save skips writes when there are no real field changes
- Download mode supports:
- direct save to Downloads
- direct save to a custom subfolder inside Downloads
- ask-for-location mode
- Custom Downloads subfolder input is compact and inline in the Download behavior section
- Auto-save overwrite or add-count conflict mode
- Inline header button toggle per provider (ChatGPT, Claude, Gemini, DeepSeek, Grok)
- Credits tab with the public GitHub repository link
- Popup settings button opens the Settings page in a new browser tab

Supported file naming keywords:
- `<WindowTitle>`
- `<ChatName>`
- `<ChatFolder>`
- `<Model>`
- `<Provider>`
- `<Date>`
- `<Time>`
- `<TotalCount>`
- `<DayCount>`
- `<ChatNameCount>`

Supported direct date and time tokens:
- `YY`
- `YYYY`
- `M`
- `MM`
- `MMM`
- `MMMM`
- `D`
- `DD`
- `H`
- `HH`
- `m`
- `mm`
- `s`
- `ss`

Default file name template:
- `<ChatNameCount*3>. <ChatName>`

`<ChatName>` is the provider-visible conversation name. `<WindowTitle>` is the browser window/tab title.

Keyword placeholders are protected before date-token replacement, so single-letter date tokens no longer corrupt `<ChatName>`, `<WindowTitle>`, or the other file-name keywords.

Numeric filename keywords support zero-left padding via `*N` (example: `<TotalCount*4>`).

## Privacy Model

Chat Export AI is designed as a local-first extension.

- Export processing happens locally in the browser
- Settings are stored with browser extension storage
- The extension does not need a cloud account
- The extension does not send chat content to an external server
- The extension does not include analytics or tracking

See [PRIVACY.md](./PRIVACY.md) for the public privacy policy text.

## Permissions

The current extension uses these permissions:
- `storage`: save persistent settings
- `downloads`: save exported files
- `activeTab`: interact with the current supported tab
- `tabs`: query the active tab when needed for status and MHT capture
- `pageCapture`: capture MHT when needed
- `debugger`: call Chrome `Page.printToPDF` for styled, selectable PDF exports
- `https://chatgpt.com/*`
- `https://claude.ai/*`
- `https://gemini.google.com/*`
- `https://www.google.com/search?*`
- `https://chat.deepseek.com/*`
- `https://grok.com/*`

## Install For Development

1. Open `chrome://extensions`
2. Enable Developer Mode
3. Click `Load unpacked`
4. Select this project folder
5. Open a supported conversation page:
   - `https://chatgpt.com/`
   - `https://claude.ai/`
   - `https://gemini.google.com/app`
   - `https://www.google.com/search?udm=50` (open a Google AI Mode conversation)
   - `https://chat.deepseek.com/`
   - `https://grok.com/`
6. Use the extension popup or the inline `EXPORT...` action if enabled

After updating an unpacked installation, click **Reload** for Chat Export AI in `chrome://extensions`, then reload any open chat tabs so they receive the updated parser.

## Project Structure

- `manifest.json`: Chrome extension manifest
- `src/providers/`: provider-specific adapters
- `src/shared/`: shared export, processing, storage, and utility modules
- `src/content/`: content script controller and inline UI
- `src/background/`: service worker and hidden PDF render-tab page/script
- `src/popup/`: popup UI
- `src/options/`: settings UI
- `src/assets/`: extension icons and static assets
- `src/vendor/`: bundled third-party client-side libraries used by the extension

## Parser Regression Checks

Run `node tests/txt-export.test.mjs` for shared TXT speaker separation, first-message whitespace trimming, custom separators and header templates. This check needs Node.js only.

With Node.js 22+ and Chrome/Chromium installed, run `node tests/chatgpt-provider.test.mjs`. Set `CHROME_PATH` if the browser is installed outside a standard location. The checks cover current and legacy ChatGPT layouts in a temporary headless browser, including message order, formatting, metadata, citations, and history scrolling.

To check a locally saved chat as well, set `CHATGPT_SNAPSHOT_PATH` to its HTML path and `CHATGPT_SNAPSHOT_URL` to the original chat URL before running the command. Snapshot scripts are removed and page network requests are blocked; private HTML is not added to the repository.

Run `node tests/gemini-google-provider.test.mjs` for Google AI Mode coverage, including its separate URL matcher and settings, prompts outside answer turns, file-name and web-reference toggles, cleanup, header anchor and history loading. Set `GEMINI_GOOGLE_SNAPSHOT_PATH` to a local HTML snapshot (including an HTML extract saved as `.txt`), and optionally `GEMINI_GOOGLE_SNAPSHOT_URL` to its original URL, to check a real conversation without adding private content to Git.

Run `node tests/grok-provider.test.mjs` for current and legacy Grok layouts, project URLs, message order, formatting, cleanup, header actions and history loading, including virtualized rows that are removed or recycled while scrolling. Set `GROK_SNAPSHOT_PATH` to a local HTML snapshot (including `.txt`) and optionally `GROK_SNAPSHOT_URL` to the original conversation URL to verify a real chat offline without adding its content to Git. A saved snapshot only contains the messages mounted when it was captured; the virtual-history regression checks collection across multiple viewport states.

## Adding New Providers

New providers are added by implementing a provider adapter under `src/providers/`.

The intended workflow is:
1. Get the exact provider URL pattern
2. Get a real HTML extract from the provider chat page
3. Find the simplest stable selectors for human and AI messages
4. Normalize extracted messages into the shared pipeline
5. Reuse the same post-processing and export modules

## Provider Notes (Known Gaps)

- ChatGPT: full adapter implemented with dedicated title/folder/model, attachments, references, and thinking extraction.
- Claude: message/title/model/share selectors are integrated; chat-folder extraction is not identified from current logs.
- Gemini: message/title/model/share selectors and uploaded-file labels are integrated; stable per-message timestamps were not identified from current logs.
- Gemini Google: Google Search AI Mode is integrated separately. The supplied DOM exposes conversation names, prompts, answers, source links and uploaded-file names. Exact model, message timestamps and reasoning hooks were not identified. Only `https://www.google.com/search` is matched; other Google domains and paths require their own onboarding.
- DeepSeek: message + visible thinking extraction are integrated; share-anchor and model selectors are heuristic because current logs depend on hash-like CSS classes.
- Grok: current semantic message markers and legacy alignment layouts are supported, including project conversations and the conversation actions header. Visible chat names take priority over the browser title. Legacy thinking labels and file chips remain supported; stable per-message timestamps and current reasoning/file-chip hooks were not identified in the supplied project snapshot. Model and project-folder extraction are not implemented.

## Status

Current status:
- Base architecture implemented
- ChatGPT, Claude, Gemini, Gemini Google, DeepSeek, and Grok support implemented
- Export pipeline implemented
- Settings UI implemented
- Public docs and store copy prepared
