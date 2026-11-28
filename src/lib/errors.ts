export type SearchErrorKind =
  "not-installed" | "no-profiles" | "accessibility" | "automation" | "switch-failed" | "unknown";

export const SETTINGS_URLS = {
  accessibility: "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility",
  automation: "x-apple.systempreferences:com.apple.preference.security?Privacy_Automation",
} as const;

export class SearchError extends Error {
  readonly kind: SearchErrorKind;
  readonly helpUri?: string;
  readonly helpTitle?: string;

  constructor(
    kind: SearchErrorKind,
    message: string,
    options: { cause?: unknown; helpUri?: string; helpTitle?: string } = {},
  ) {
    super(message, { cause: options.cause });
    this.name = "SearchError";
    this.kind = kind;
    this.helpUri = options.helpUri;
    this.helpTitle = options.helpTitle;
  }

  get title(): string {
    switch (this.kind) {
      case "not-installed":
        return "Search Browser Not Found";
      case "no-profiles":
        return "No Profiles Found";
      case "accessibility":
        return "Accessibility Access Needed";
      case "automation":
        return "Automation Access Needed";
      case "switch-failed":
        return "Could Not Switch Profile";
      default:
        return "Something Went Wrong";
    }
  }

  get description(): string {
    switch (this.kind) {
      case "accessibility":
        return "Raycast needs Accessibility access to read Search's Profile menu and click it. Open System Settings → Privacy & Security → Accessibility, turn on Raycast, then try again.";
      case "automation":
        return "Raycast needs permission to control System Events. Open System Settings → Privacy & Security → Automation, turn on System Events for Raycast, then try again.";
      default:
        return this.message;
    }
  }
}

/** Maps raw osascript / Node errors to errors the UI can explain. */
export function asSearchError(error: unknown, fallbackKind: SearchErrorKind = "unknown"): SearchError {
  if (error instanceof SearchError) {
    return error;
  }

  const text = errorText(error);

  if (/-25211/.test(text) || /assistive access|accessibility/i.test(text)) {
    return new SearchError("accessibility", "Raycast is not allowed to use Accessibility features.", {
      cause: error,
      helpUri: SETTINGS_URLS.accessibility,
      helpTitle: "Open Accessibility Settings",
    });
  }

  if (/-1743/.test(text) || /not authori[sz]ed to send apple events/i.test(text)) {
    return new SearchError("automation", "Raycast is not allowed to control System Events.", {
      cause: error,
      helpUri: SETTINGS_URLS.automation,
      helpTitle: "Open Automation Settings",
    });
  }

  if (/-10814|application isn't running|nie jest uruchomion/i.test(text)) {
    return new SearchError("switch-failed", "Search is not running and could not be launched.", { cause: error });
  }

  return new SearchError(fallbackKind, text || "An unexpected error occurred.", { cause: error });
}

function errorText(error: unknown): string {
  if (typeof error === "string") {
    return error;
  }

  if (error instanceof Error) {
    const stderr = (error as Error & { stderr?: string }).stderr;
    return [error.message, stderr].filter(Boolean).join("\n");
  }

  return String(error);
}
