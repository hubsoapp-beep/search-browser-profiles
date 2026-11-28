import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { getPreferenceValues } from "@raycast/api";
import { runAppleScript } from "@raycast/utils";
import { asSearchError, SearchError } from "./errors";
import { spaceColour } from "./palette";

const execFileAsync = promisify(execFile);

export const SEARCH_BUNDLE_ID = "com.officecommun.search";
export const SEARCH_DOWNLOAD_URL = "https://searchbrowser.app";
const DEFAULT_DIRECTORY = join(homedir(), "Library", "Application Support", "Search");

export type Preferences = {
  profilesDirectory?: string;
  hideNumberPrefix?: boolean;
};

export type Profile = {
  id: string;
  /** The name exactly as Search stores it, e.g. "01_OSOBISTE". */
  name: string;
  /** The name shown in Raycast, e.g. "OSOBISTE". */
  displayName: string;
  spaceName?: string;
  spaceIcon?: string;
  colour: string;
  isActive: boolean;
  keywords: string[];
};

export type ProfileSnapshot = {
  profiles: Profile[];
  activeProfile: string | null;
  directory: string;
};

type ProfileRecord = {
  id?: string;
  name?: string;
  home?: string;
};

type SpaceRecord = {
  id?: string;
  name?: string;
  icon?: string;
  colour?: number;
};

/* -------------------------------------------------------------------------- */
/* AppleScript                                                                */
/* -------------------------------------------------------------------------- */

const MENU_STATE_SCRIPT = `
on run
  set menuNames to {}
  set activeName to ""
  tell application "System Events"
    tell process "Search"
      set profileMenu to menu 1 of menu item "Profile" of menu 1 of menu bar item "File" of menu bar 1
      repeat with menuItem in menu items of profileMenu
        try
          set itemName to name of menuItem as text
          if itemName is not "missing value" then
            set end of menuNames to itemName
            if itemName ends with " ✓" then set activeName to text 1 thru -3 of itemName
          end if
        end try
      end repeat
    end tell
  end tell
  set AppleScript's text item delimiters to linefeed
  set joinedNames to menuNames as text
  set AppleScript's text item delimiters to ""
  return joinedNames & linefeed & activeName
end run
`;

const SWITCH_SCRIPT = `
on run argv
  set targetName to item 1 of argv
  tell application "System Events"
    tell process "Search"
      set frontmost to true
      set profileMenu to menu 1 of menu item "Profile" of menu 1 of menu bar item "File" of menu bar 1
      repeat with menuItem in menu items of profileMenu
        try
          set itemName to name of menuItem as text
          if itemName ends with " ✓" then set itemName to text 1 thru -3 of itemName
          if itemName is targetName then
            click menuItem
            return "ok"
          end if
        end try
      end repeat
    end tell
  end tell
  return "not-found"
end run
`;

const NEW_PROFILE_SCRIPT = `
tell application "System Events"
  tell process "Search"
    set frontmost to true
    click menu item "New Profile…" of menu 1 of menu item "Profile" of menu 1 of menu bar item "File" of menu bar 1
  end tell
end tell
`;

/* -------------------------------------------------------------------------- */
/* Reading profiles                                                           */
/* -------------------------------------------------------------------------- */

export function profilesDirectory(preference?: string): string {
  const value = preference?.trim();

  if (!value) {
    return DEFAULT_DIRECTORY;
  }

  const expanded = value.startsWith("~") ? join(homedir(), value.slice(1)) : value;
  return expanded.endsWith(".json") ? dirname(expanded) : expanded;
}

export function currentProfilesDirectory(): string {
  const { profilesDirectory: preference } = getPreferenceValues<Preferences>();
  return profilesDirectory(preference);
}

async function readJsonFile<T>(path: string): Promise<T> {
  const contents = await readFile(path, "utf8");
  return JSON.parse(contents) as T;
}

async function readProfilesFile(directory: string): Promise<ProfileRecord[]> {
  const path = join(directory, "profiles.json");

  try {
    const parsed = await readJsonFile<unknown>(path);
    if (!Array.isArray(parsed)) {
      throw new SearchError("no-profiles", `${path} does not contain a list of profiles.`);
    }
    return parsed as ProfileRecord[];
  } catch (error) {
    if (isMissingFile(error)) {
      throw new SearchError(
        "no-profiles",
        `Search has not saved any profiles yet (${path}). Open Search, create a profile with File → Profile → New Profile… and try again.`,
        { cause: error },
      );
    }
    throw asSearchError(error, "no-profiles");
  }
}

async function readSpacesFile(directory: string): Promise<SpaceRecord[]> {
  try {
    const parsed = await readJsonFile<unknown>(join(directory, "spaces.json"));
    return Array.isArray(parsed) ? (parsed as SpaceRecord[]) : [];
  } catch {
    // Spaces only enrich the list; profiles still work without them.
    return [];
  }
}

function isMissingFile(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "ENOENT";
}

export function stripNumberPrefix(name: string): string {
  return name.replace(/^\d+[\s._-]+/, "").trim() || name;
}

export type ProfileList = {
  profiles: Profile[];
  directory: string;
};

/**
 * Reads the profile list from disk. This is fast and deliberately does not
 * touch AppleScript, so the list can render before the active profile is known.
 */
export async function loadProfileList(): Promise<ProfileList> {
  const directory = currentProfilesDirectory();
  const [records, spaces] = await Promise.all([readProfilesFile(directory), readSpacesFile(directory)]);

  const spaceById = new Map(spaces.filter((space) => space.id).map((space) => [space.id as string, space]));
  const profiles = records
    .filter((record): record is Required<Pick<ProfileRecord, "name">> & ProfileRecord => Boolean(record?.name))
    .map((record, index) => {
      const space = record.home ? spaceById.get(record.home) : undefined;
      const displayName = stripNumberPrefix(record.name);

      return {
        id: record.id ?? record.home ?? `${index}`,
        name: record.name,
        displayName,
        spaceName: space?.name,
        spaceIcon: space?.icon,
        colour: spaceColour(space?.colour, index),
        isActive: false,
        keywords: [record.name, displayName, space?.name ?? "", `${index + 1}`].filter(Boolean),
      } satisfies Profile;
    });

  if (profiles.length === 0) {
    throw new SearchError("no-profiles", "profiles.json does not contain any profiles.");
  }

  return { profiles, directory };
}

export function applyActiveProfile(snapshot: ProfileSnapshot, activeProfile: string | null): ProfileSnapshot {
  return {
    ...snapshot,
    activeProfile,
    profiles: snapshot.profiles.map((profile) => ({ ...profile, isActive: profile.name === activeProfile })),
  };
}

export async function loadProfileSnapshot(): Promise<ProfileSnapshot> {
  const list = await loadProfileList();
  const activeProfile = await readActiveProfileSafely();
  return applyActiveProfile({ ...list, activeProfile: null }, activeProfile);
}

/* -------------------------------------------------------------------------- */
/* Talking to Search                                                          */
/* -------------------------------------------------------------------------- */

export async function isSearchRunning(): Promise<boolean> {
  try {
    await execFileAsync("/usr/bin/pgrep", ["-x", "Search"]);
    return true;
  } catch {
    return false;
  }
}

export async function openSearch(): Promise<void> {
  try {
    await execFileAsync("/usr/bin/open", ["-b", SEARCH_BUNDLE_ID]);
  } catch (error) {
    throw new SearchError("not-installed", `Search could not be opened. Install it from ${SEARCH_DOWNLOAD_URL}.`, {
      cause: error,
    });
  }
}

export async function readMenuState(timeout = 10000): Promise<{ names: string[]; active: string | null }> {
  const output = await runAppleScript(MENU_STATE_SCRIPT, [], { timeout });
  const lines = output.replace(/\r/g, "").split("\n");
  const active = (lines.pop() ?? "").trim();
  const names = lines.map((line) => line.trim()).filter(Boolean);

  return { names, active: active || null };
}

export async function readActiveProfileSafely(): Promise<string | null> {
  try {
    if (!(await isSearchRunning())) {
      return null;
    }
    const { active } = await readMenuState(3000);
    return active;
  } catch {
    // The active mark is a nice-to-have. Switching reports permission
    // problems with a proper explanation instead.
    return null;
  }
}

export async function readActiveProfile(): Promise<string | null> {
  const state = await readMenuState();
  return state.active;
}

async function waitForMenu(timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  let lastError: unknown;

  while (Date.now() < deadline) {
    try {
      const state = await readMenuState();
      if (state.names.length > 0) {
        return;
      }
    } catch (error) {
      const searchError = asSearchError(error);
      if (searchError.kind === "accessibility" || searchError.kind === "automation") {
        throw searchError;
      }
      lastError = error;
    }

    await sleep(200);
  }

  if (lastError) {
    throw asSearchError(lastError, "switch-failed");
  }

  throw new SearchError("switch-failed", "Search is not responding. Open it once, then try again.");
}

export async function ensureSearchReady(): Promise<void> {
  if (!(await isSearchRunning())) {
    await openSearch();
    await waitForMenu(20000);
    return;
  }

  await waitForMenu(5000);
}

export async function switchToProfile(name: string): Promise<void> {
  await ensureSearchReady();

  const result = await runAppleScript(SWITCH_SCRIPT, [name], { timeout: 20000 });
  const status = result.trim();

  if (status === "not-found") {
    throw new SearchError("switch-failed", `Search did not find a profile named “${name}”.`);
  }

  await waitForActiveProfile(name, 6000);
}

async function waitForActiveProfile(name: string, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  let lastError: unknown;

  while (Date.now() < deadline) {
    try {
      const active = await readActiveProfile();
      if (active === name) {
        return;
      }
    } catch (error) {
      lastError = error;
    }

    await sleep(150);
  }

  if (lastError) {
    throw asSearchError(lastError, "switch-failed");
  }

  throw new SearchError(
    "switch-failed",
    `Search is still showing a different profile. Try again, or switch to “${name}” from File → Profile in Search.`,
  );
}

export async function showNewProfileDialog(): Promise<void> {
  await ensureSearchReady();
  await runAppleScript(NEW_PROFILE_SCRIPT, [], { timeout: 15000 });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
