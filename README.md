# Search Browser Profiles

[![CI](https://github.com/hubsoapp-beep/search-browser-profiles/actions/workflows/ci.yml/badge.svg)](https://github.com/hubsoapp-beep/search-browser-profiles/actions/workflows/ci.yml)

A [Raycast](https://raycast.com) extension for [Search](https://searchbrowser.app), the Arc-style browser for macOS. It puts every Search profile one keystroke away — switch profiles like you switch Arc spaces, without touching the mouse.

<!-- Screenshots are added in metadata/ once the extension is published. -->

![Switch Profile](metadata/search-browser-profiles-1.png)

## Why

Search keeps each brand, client or project in its own profile, because each one signs in with a different Google account. Switching profiles from the browser means opening `File → Profile` and picking a name.

This extension turns that into a Raycast command you can put on a hotkey:

- **Switch Profile** — type a few letters, press Return.
- **Next Profile** / **Previous Profile** — cycle through profiles in the same order as Search's own menu. Perfect for `⌥⌘]` / `⌥⌘[` or a Hyper key.
- **Profiles Menu** — an optional menu bar dropdown with every profile.

The list is read from Search itself, so it always matches the browser: names, order, space names, space colours and icons.

## Features

- Reads `profiles.json` and `spaces.json` from `~/Library/Application Support/Search` — no configuration, no duplicate profile list to maintain.
- Shows the active profile with an **Active** tag.
- Uses each space's own colour and icon in the list.
- Verifies the switch actually happened before reporting success instead of firing and forgetting.
- Launches Search if it is not running.
- Actions to create a new profile, copy a profile name, open Search, and reveal the profiles folder.
- Local only: no network requests, no analytics, no data collection.

## Requirements

- macOS 14 Sonoma or later
- [Search](https://searchbrowser.app) 1.0.22 or later with at least two profiles
- Raycast 1.104 or later
- **Accessibility** access for Raycast — required to click Search's `File → Profile` menu
- **Automation** access for System Events — macOS asks once, on the first switch

## Install

### Raycast Store

Once the extension is accepted: search for **Search Browser Profiles** in the Raycast Store.

### From source

```bash
git clone https://github.com/hubsoapp-beep/search-browser-profiles.git
cd search-browser-profiles
npm install
npm run dev
```

`npm run dev` builds the extension and installs it into Raycast in development mode. Search for **Switch Profile** in Raycast.

> **Keep the checkout in a path without spaces.** Raycast's development session does not register extensions whose project path contains a space, so `~/Documents/My Projects/...` will not show up. Use something like `~/Developer/search-browser-profiles`.

## Recommended hotkeys

Open Raycast → Settings → Extensions → Search Browser Profiles and assign:

| Command          | Suggested hotkey |
| ---------------- | ---------------- |
| Switch Profile   | `⌥ ⌘ P`          |
| Next Profile     | `⌥ ⌘ ]`          |
| Previous Profile | `⌥ ⌘ [`          |

Avoid `⌘⇧3/4/5` — macOS uses them for screenshots, and Search's own per-profile shortcuts live in the browser, not in Raycast.

## How it works

Search's scripting dictionary is read-only: a script can ask for a window's space name, profile name and its tabs, but there is no `switch profile` command, and the app registers no URL scheme for profiles.

The extension therefore:

1. reads `~/Library/Application Support/Search/profiles.json` for the profile list and `spaces.json` for names, colours and icons;
2. asks System Events to click the matching item in `File → Profile`;
3. polls the menu's checkmark until the requested profile is active, then reports success.

The whole switch takes roughly 0.3–0.6 s, most of it Search's own window animation. No configuration file is written and nothing in the browser is modified.

## Troubleshooting

**“Accessibility Access Needed”**
Raycast needs to click a menu item. Open System Settings → Privacy & Security → Accessibility, enable Raycast, then run the command again. The extension's error screen has a button that opens the right pane.

**“Automation Access Needed”**
macOS is asking whether Raycast may control System Events. Open System Settings → Privacy & Security → Automation and enable System Events for Raycast.

**“No Profiles Found”**
Search has not saved `profiles.json` yet. Open Search → `File → Profile → New Profile…`, create a second profile, then refresh. If you keep Search's data somewhere else, set the folder in the extension preferences.

**“Could Not Switch Profile”**
Search was probably busy or its menu was open. Try again; if it keeps failing, switch once by hand from `File → Profile` and check that the profile still exists.

**Profile names**
Search allows duplicate names. The extension matches the first exact name in menu order.

## Preferences

| Preference           | Default                                | Description                                                                       |
| -------------------- | -------------------------------------- | --------------------------------------------------------------------------------- |
| Profiles Folder      | `~/Library/Application Support/Search` | Folder containing `profiles.json`. Useful for a non-standard setup.               |
| Hide number prefixes | on                                     | Shows `OSOBISTE` instead of `01_OSOBISTE`. The original name is still searchable. |

## Development

```bash
npm install       # install dependencies
npm run dev       # build + install into Raycast in development mode
npm run typecheck # TypeScript, no emit
npm run lint      # Raycast manifest + code lint
npm run build     # production build for the Store
```

The code is split into three parts:

- `src/lib/search-browser.ts` — everything that talks to macOS: reading Search's JSON, AppleScript menu automation, switching and verification.
- `src/lib/*` — palette and icon mapping, typed errors, shared hooks.
- `src/*.tsx`, `src/*.ts` — one file per Raycast command.

## Publishing to the Raycast Store

1. Check `author` in `package.json`. It must be the username on your [Raycast account](https://www.raycast.com/account) — the Store rejects a mismatch, and `ray lint` verifies that the username exists.
2. Add three or more 2000×1250 screenshots to `metadata/` (for example `search-browser-profiles-1.png`).
3. Run `npm run lint` and `npm run build`.
4. Fork [raycast/extensions](https://github.com/raycast/extensions), copy this folder to `extensions/search-browser-profiles`, commit, and open a pull request.
5. The Raycast team reviews the PR and publishes the extension.

## Privacy

The extension only reads Search's local JSON files and asks macOS to press a menu item. It makes no network requests and stores nothing except Raycast's own preferences.

## License

MIT © Miłosz Zając
