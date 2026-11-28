import { Action, ActionPanel, Color, getPreferenceValues, Icon, Keyboard, List, open, showHUD } from "@raycast/api";
import { useState } from "react";
import { spaceIcon } from "./lib/icons";
import {
  openSearch,
  Preferences,
  Profile,
  SEARCH_DOWNLOAD_URL,
  showNewProfileDialog,
  switchToProfile,
} from "./lib/search-browser";
import { showSearchError } from "./lib/toast";
import { useProfiles } from "./lib/use-profiles";

export default function Command() {
  const { snapshot, error, isLoading, reload } = useProfiles();
  const { hideNumberPrefix = true } = getPreferenceValues<Preferences>();
  const [switchingTo, setSwitchingTo] = useState<string | null>(null);

  async function handleSwitch(profile: Profile) {
    setSwitchingTo(profile.id);

    try {
      await switchToProfile(profile.name);
      await showHUD(`Switched to ${profile.displayName}`);
    } catch (caught) {
      await showSearchError(caught, "Could Not Switch Profile");
    } finally {
      setSwitchingTo(null);
    }
  }

  async function handleCreate() {
    try {
      await showNewProfileDialog();
      await reload();
    } catch (caught) {
      await showSearchError(caught, "Could Not Create Profile");
    }
  }

  async function handleOpenSearch() {
    try {
      await openSearch();
    } catch (caught) {
      await showSearchError(caught);
    }
  }

  const profiles = snapshot?.profiles ?? [];

  return (
    <List
      isLoading={isLoading || Boolean(switchingTo)}
      navigationTitle="Search Browser Profiles"
      searchBarPlaceholder="Search profiles…"
    >
      {profiles.map((profile) => (
        <List.Item
          key={profile.id}
          icon={{ source: spaceIcon(profile.spaceIcon), tintColor: profile.colour }}
          title={hideNumberPrefix ? profile.displayName : profile.name}
          subtitle={profile.spaceName}
          keywords={profile.keywords}
          accessories={buildAccessories(profile, hideNumberPrefix)}
          actions={
            <ActionPanel>
              <Action
                title={profile.isActive ? "Switch to Profile (Active)" : "Switch to Profile"}
                icon={Icon.Switch}
                onAction={() => handleSwitch(profile)}
              />
              <Action
                title="Create New Profile…"
                icon={Icon.AddPerson}
                shortcut={{ modifiers: ["shift", "cmd"], key: "n" }}
                onAction={handleCreate}
              />
              <Action.CopyToClipboard
                title="Copy Profile Name"
                content={profile.name}
                shortcut={Keyboard.Shortcut.Common.Copy}
              />
              <Action
                title="Open Search"
                icon={Icon.Globe}
                shortcut={Keyboard.Shortcut.Common.Open}
                onAction={handleOpenSearch}
              />
              <Action
                title="Show Profiles Folder"
                icon={Icon.Folder}
                shortcut={{ modifiers: ["shift", "cmd"], key: "f" }}
                onAction={() => snapshot && void open(snapshot.directory)}
              />
              <Action
                title="Refresh"
                icon={Icon.ArrowClockwise}
                shortcut={Keyboard.Shortcut.Common.Refresh}
                onAction={() => void reload()}
              />
            </ActionPanel>
          }
        />
      ))}

      {error ? (
        <List.EmptyView
          title={error.title}
          description={error.description}
          icon={error.kind === "accessibility" || error.kind === "automation" ? Icon.Warning : Icon.ExclamationMark}
          actions={
            <ActionPanel>
              {error.helpUri ? (
                <Action
                  title={error.helpTitle ?? "Open Settings"}
                  icon={Icon.Gear}
                  onAction={() => void open(error.helpUri as string)}
                />
              ) : null}
              {error.kind === "not-installed" ? (
                <Action.OpenInBrowser title="Download Search" icon={Icon.Download} url={SEARCH_DOWNLOAD_URL} />
              ) : null}
              {error.kind === "no-profiles" ? (
                <Action title="Create New Profile…" icon={Icon.AddPerson} onAction={handleCreate} />
              ) : null}
              <Action title="Open Search" icon={Icon.Globe} onAction={handleOpenSearch} />
              <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={() => void reload()} />
            </ActionPanel>
          }
        />
      ) : null}
    </List>
  );
}

function buildAccessories(profile: Profile, hideNumberPrefix: boolean): List.Item.Accessory[] {
  const accessories: List.Item.Accessory[] = [];

  if (hideNumberPrefix) {
    const number = profile.name.match(/^(\d+)/)?.[1];
    if (number) {
      accessories.push({ text: number });
    }
  }

  if (profile.isActive) {
    accessories.push({ tag: { value: "Active", color: Color.Green } });
  }

  return accessories;
}
