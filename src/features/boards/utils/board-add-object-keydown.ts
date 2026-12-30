export type BoardAddObjectEscapeAction = "close" | "hold" | "ignore";

/**
 * When the add-object form is open, Escape closes only that form first.
 * While a create request is pending the form is held open; otherwise the
 * board overlay's own Escape handler closes the dialog.
 */
export function resolveBoardAddObjectEscapeAction(params: {
  key: string;
  isOpen: boolean;
  pending: boolean;
}): BoardAddObjectEscapeAction {
  if (params.key !== "Escape" || !params.isOpen) return "ignore";
  return params.pending ? "hold" : "close";
}
