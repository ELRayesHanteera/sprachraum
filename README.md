# Sprachraum

[Open Sprachraum](https://elrayeshanteera.github.io/sprachraum/) to practise German in a browser. Choose a task, speak or write, and take the generated prompt to any AI. Studying offline needs no account or paid API. For automatic sync use **Settings → Device sync** on each trusted device. See the [learning plan](docs/learning.md) and [sync and recovery guide](docs/sync.md).

## Open on this laptop

From the repository directory in PowerShell, run `./Start-Sprachraum.ps1` and open [the study room](http://127.0.0.1:4173/). Close the server with Ctrl+C. The launcher installs project-local packages and builds the app on its first run. Node 22.12+ is required. On a fresh checkout or after pulling new source, use these commands.

```powershell
npm ci
npm run build
npm run serve
```

## Your first visit

1. Open **First assessment**. Answer aloud before revealing the next prompt. For the listening task use your device's German speech voice. Type your short argument and save your five self-ratings. Your first sample sets a baseline.
2. Pick any remaining activity. In **New vocabulary**, attempt the German expression from a cue first. Check the evidence and use the expression twice. Grade only your original attempt. A 1 on new material is normal.
3. Open **Conversation**. Pick voice or writing and copy the whole generated prompt into a fresh conversation in the AI of your choice. Check for personal information before sending it. Aim for 15 contributions. Say **Auswertung**, practice the corrections, then say **Export**. Paste the resulting JSON into the same task. Review the quotes, adjust the scores and discard dubious entries before saving. Pasting text alone never changes your schedule.
4. Leave whenever you need. Closing the tab pauses the same session. **Finish session** begins the next allocation, preserving unfinished steps. Points are awarded for completed activities. There is no minimum and no penalty for time away. Open **Progress** for evidence and **Settings** for backups.

## Phone, travel and privacy

- **Same trusted network**. Start with `./Start-Sprachraum.ps1 -Lan` or `npm run lan` instead of the loopback server. Open the printed LAN address on the phone. This exposes only the built static files to that network, with no history or upload endpoints. Keep the laptop awake. Do not forward ports on the router. Changing address, port or browser changes the local storage location.
- **Away from home** — Use the [HTTPS site](https://elrayeshanteera.github.io/sprachraum/) on any device. GitHub Pages serves only the compiled app, including its public project address and publishable key. Supabase stores signed-in study records. The laptop can be off. To transfer older progress, first sign in at the original browser address and wait for **Synced**. Each address has separate local storage.
- **Offline**. After the first online load, the production service worker caches the study room, fonts, exercises and dictionary on supported HTTPS sites and loopback hosts. [Service workers require a secure context](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers). A plain LAN IP over HTTP generally cannot install one. Media links require connectivity. German read-aloud depends on the device. Install a German voice for offline listening. To update, close other tabs after the new version loads and reopen.
- **Progress** — Work is saved to IndexedDB first. Sign in on each device to follow the same study record. Check for **Synced** before handing off work immediately. Offline edits upload automatically once the app is online and running. Export a private JSON backup before clearing site data. Settings lets you import a backup and confirm replacement. Backups contain notes and history in plain text. See [sync and recovery](docs/sync.md) for exceptions.

## Development and data

`npm run dev` starts the Vite development server. `npm test` covers learning, UI and synchronization. `npm run test:db` separately tests the migration using a temporary local PostgreSQL cluster. `npm run build` type-checks and creates the portable dist directory. The server does not need Python. Data preparation uses a local Python virtual environment and standard library scripts. No raw dictionaries or personal data belong in Git.

The [vocabulary sources, licensing and rebuild instructions](public/data/SOURCES.md) document the mixed-source ranking, dictionary enrichment, and attribution of linked sentence examples. The curated frames are separate. Review individual forms against the linked dictionary as needed. The illustrations are drawn by [tools/landscape.mjs](tools/landscape.mjs). The printed edition uses locally bundled Lora and Source Sans 3 under their included font licenses.
