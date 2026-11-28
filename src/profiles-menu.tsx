import { Color, Icon, MenuBarExtra, open, showHUD } from "@raycast/api";
import { useEffect } from "react";
import { cycleProfile } from "./lib/cycle";
import { spaceIcon } from "./lib/icons";
import { openSearch, Profile, showNewProfileDialog, switchToProfile } from "./lib/search-browser";
import { showSearchError } from "./lib/toast";
import { useProfiles } from "./lib/use-profiles";

export default function Command() {
  const { snapshot, error, isLoading, reload } = useProfiles();

  useEffect(() => {
    const timer = setInterval(() => {
      void reload();
    }, 60000);

    return () => clearInterval(timer);
  }, [reload]);

  async function handleSwitch(profile: Profile) {
    try {
      await switchToProfile(profile.name);
      await showHUD(`Switched to ${profile.displayName}`);
    } catch (caught) {
      await showSearchError(caught, "Could Not Switch Profile");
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
    <MenuBarExtra icon={Icon.TwoArrowsClockwise} tooltip="Search browser profiles" isLoading={isLoading}>
      {profiles.map((profile) => (
        <MenuBarExtra.Item
          key={profile.id}
          title={profile.displayName}
          subtitle={profile.spaceName}
          icon={
            profile.isActive
              ? { source: Icon.CheckCircle, tintColor: Color.Green }
              : { source: spaceIcon(profile.spaceIcon), tintColor: profile.colour }
          }
          onAction={() => void handleSwitch(profile)}
        />
      ))}

      {profiles.length === 0 ? (
        <MenuBarExtra.Item
          title={error?.title ?? "No profiles found"}
          icon={Icon.ExclamationMark}
          onAction={() => void reload()}
        />
      ) : null}

      <MenuBarExtra.Section title="Switch">
        <MenuBarExtra.Item title="Next Profile" icon={Icon.ArrowRight} onAction={() => void cycleProfile(1)} />
        <MenuBarExtra.Item title="Previous Profile" icon={Icon.ArrowLeft} onAction={() => void cycleProfile(-1)} />
      </MenuBarExtra.Section>

      <MenuBarExtra.Section title="Search">
        <MenuBarExtra.Item title="Create New Profile…" icon={Icon.AddPerson} onAction={handleCreate} />
        <MenuBarExtra.Item title="Open Search" icon={Icon.Globe} onAction={handleOpenSearch} />
        <MenuBarExtra.Item title="Refresh" icon={Icon.ArrowClockwise} onAction={() => void reload()} />
        {error?.helpUri ? (
          <MenuBarExtra.Item
            title={error.helpTitle ?? "Open Settings"}
            icon={Icon.Gear}
            onAction={() => void open(error.helpUri as string)}
          />
        ) : null}
      </MenuBarExtra.Section>
    </MenuBarExtra>
  );
}
