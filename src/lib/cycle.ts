import { showHUD } from "@raycast/api";
import { loadProfileSnapshot, switchToProfile } from "./search-browser";
import { showSearchError } from "./toast";

/**
 * Switches to the next or previous profile in the same order as Search's
 * own File → Profile menu (which is also the order of its ⌘1…⌘9 shortcuts).
 */
export async function cycleProfile(direction: 1 | -1): Promise<void> {
  try {
    const { profiles, activeProfile } = await loadProfileSnapshot();
    const currentIndex = profiles.findIndex((profile) => profile.name === activeProfile);

    const nextIndex =
      currentIndex === -1
        ? direction === 1
          ? 0
          : profiles.length - 1
        : (currentIndex + direction + profiles.length) % profiles.length;

    const target = profiles[nextIndex];

    await switchToProfile(target.name);
    await showHUD(`Switched to ${target.displayName}`);
  } catch (caught) {
    await showSearchError(caught, "Could Not Switch Profile");
  }
}
