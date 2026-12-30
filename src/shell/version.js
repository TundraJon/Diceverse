// The app version: the one place the number is written. Every build commit raises it by 0.01 (see CLAUDE.md). The menu and the Settings title bar both show it.
export const APP_VERSION = '0.18';
export function versionTag() {
  const t = document.createElement('span');
  t.className = 'ver';
  t.textContent = `(v${APP_VERSION})`;
  return t;
}
