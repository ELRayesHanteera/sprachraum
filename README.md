# Sprachraum

A private, browser-based German study room. Choose a session, speak or write, and take a portable prompt to any AI you like. No integrated chat, account or paid API. The learning plan is in [docs/learning.md](docs/learning.md).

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
- **Away from home**. A laptop left on at home is not automatically reachable on mobile data. The repository includes an optional manual [GitHub Pages workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). To publish, choose GitHub Actions in Settings → Pages if available, then run Publish study room on main in Actions. Only dist is uploaded. Treat the site itself as public. This workflow never publishes automatically on push. The static site contains no personal profile, reports or API secrets.
- **Offline**. After the first online load, the production service worker caches the study room, fonts, exercises and dictionary on supported HTTPS sites and loopback hosts. [Service workers require a secure context](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers). A plain LAN IP over HTTP generally cannot install one. Media links require connectivity. German read-aloud depends on the device. Install a German voice for offline listening. To update, close other tabs after the new version loads and reopen.
- **Progress**. Each browser origin has a separate IndexedDB. Use Settings → Export backup, transfer the JSON privately and choose Import backup on the other device. Verify the counts. Replacement overwrites the target copy and does not merge. Use one active device at a time and back up regularly. Private browsing and cleared site data can lose progress. Backups contain your notes and learning history in plain text. The optional speech feature uses the browser's voice service, which may depend on a network.

## Development and data

`npm run dev` starts the Vite development server. `npm test` runs the focused checks. `npm run build` type-checks and creates the portable dist directory. The server does not need Python. Data preparation uses a local Python virtual environment and standard library scripts. No raw dictionaries or personal data belong in Git.

The [vocabulary sources, licensing and rebuild instructions](public/data/SOURCES.md) document the mixed-source ranking, dictionary enrichment, and attribution of linked sentence examples. The curated frames are separate. Review individual forms against the linked dictionary as needed. The illustrations are drawn by [tools/landscape.mjs](tools/landscape.mjs). The printed edition uses locally bundled Lora and Source Sans 3 under their included font licenses.
