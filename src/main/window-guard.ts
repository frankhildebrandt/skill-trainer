import { shell, type Event, type WebContents } from "electron";
import { isAppUrl, isExternalLink } from "./app-origin";

/**
 * Keeps a window on the app renderer: navigations and redirects elsewhere are cancelled, new
 * windows are always denied, and only https links are forwarded to the system browser.
 */
export function guardContents(contents: WebContents): void {
  const stayInApp = (event: Event, url: string) => {
    if (!isAppUrl(url)) event.preventDefault();
  };
  contents.on("will-navigate", stayInApp);
  contents.on("will-redirect", stayInApp);
  contents.setWindowOpenHandler(({ url }) => {
    if (isExternalLink(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
}
