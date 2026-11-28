import { open, showToast, Toast } from "@raycast/api";
import { asSearchError } from "./errors";

export async function showSearchError(error: unknown, title?: string): Promise<void> {
  const searchError = asSearchError(error);

  await showToast({
    style: Toast.Style.Failure,
    title: title ?? searchError.title,
    message: searchError.message,
    primaryAction: searchError.helpUri
      ? {
          title: searchError.helpTitle ?? "Open Settings",
          onAction: (toast) => {
            void open(searchError.helpUri as string);
            void toast.hide();
          },
        }
      : undefined,
  });
}
