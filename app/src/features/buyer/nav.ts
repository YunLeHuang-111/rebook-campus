/**
 * Back behaviour: use browser history when the previous entry is inside the app
 * (keeps search filters, T09), otherwise go to a safe in-app fallback.
 * App.navigate stores { rbIndex } in history.state.
 */
export function goBack(navigate: (path: string) => void, fallback: string): void {
  const idx = (window.history.state as { rbIndex?: number } | null)?.rbIndex;
  if (typeof idx === 'number' && idx > 0) window.history.back();
  else navigate(fallback);
}
