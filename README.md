# yapin-Obsidian-settings
About template, plugins, tutorial information

## Folder plugins
- Which is save the isolated plugins
- These plugins can be install offline

## Folder themes
- Which is save the custom theme
- People can change the themes' css

## Folder snippets
- CSS snippets; enable them in Settings → Appearance → CSS snippets
- `mermaid-readable-dark.css`: Mermaid sequence diagrams and flowcharts in the Monokai colors (Obsidian 1.15 renderer)

## Local changes to plugins (Obsidian 1.15.1)
Updating these plugins from Community plugins overwrites the changes below.

- **note-refactor-obsidian 1.8.2**: 3 constructor calls use `Reflect.construct`, so the plugin loads on Obsidian 1.15 (it failed with "Class constructor cannot be invoked without 'new'").
- **in-file-nav-history 1.2.0**:
  - jumps inside one note are checked up to 600 ms instead of once at 80 ms, so they are also recorded in editing mode;
  - in editing mode, Back returns to the line of the clicked link, not the cursor;
  - jumps to an image or PDF opened in the same pane are recorded too, so Back returns to the clicked link.
- **in-file-arrows** (local plugin, not in Community plugins): the ← → arrows, `Ctrl+Alt+←/→` and the View menu use In-File history, also while the pane shows an image or PDF. Needs in-file-nav-history.
- Code comments in these plugins are in en-US.
- `in-file-nav-history/data.json` is only click history and is not kept here.

## Startup behavior

To reopen the files you had open when you last quit, select **Settings → Files and links → Default file to open → Last opened**. Obsidian saves this per vault as `"openBehavior": ""` in `.obsidian/app.json`.

## Obsidian folder tree 2026/12/04
```
.obsidian
├── appearance.json
├── app.json
├── backlink.json
├── community-plugins.json
├── core-plugins.json
├── core-plugins-migration.json
├── daily-notes.json
├── graph.json
├── hotkeys.json
├── page-preview.json
├── plugins
│   ├── calendar
│   │   ├── data.json
│   │   ├── main.js
│   │   └── manifest.json
│   ├── dataview
│   │   ├── data.json
│   │   ├── main.js
│   │   ├── manifest.json
│   │   └── styles.css
│   ├── in-file-arrows
│   │   ├── main.js
│   │   └── manifest.json
│   ├── in-file-nav-history
│   │   ├── data.json
│   │   ├── main.js
│   │   └── manifest.json
│   ├── note-refactor-obsidian
│   │   ├── data.json
│   │   ├── main.js
│   │   ├── manifest.json
│   │   └── styles.css
│   ├── obsidian-languagetool-plugin
│   │   ├── data.json
│   │   ├── main.js
│   │   ├── manifest.json
│   │   ├── README.md
│   │   └── styles.css
│   └── quick-latex
│       ├── main.js
│       ├── manifest.json
│       └── styles.css
├── snippets
│   └── mermaid-readable-dark.css
├── themes
│   └── monokai-for-obsidian.css
├── types.json
└── workspace.json

11 directories, 38 files
```
