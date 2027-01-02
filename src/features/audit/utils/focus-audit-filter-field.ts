export function focusAuditFilterField(elementId: string): void {
  if (typeof document === "undefined" || elementId.length === 0) return;
  const element = document.getElementById(elementId);
  if (element instanceof HTMLElement) element.focus();
}
