import { describe, expect, it } from "vitest";
import { resolveBoardAddObjectEscapeAction } from "./board-add-object-keydown";

describe("resolveBoardAddObjectEscapeAction", () => {
  it("closes the add-object form first when Escape is pressed while open", () => {
    expect(resolveBoardAddObjectEscapeAction({ key: "Escape", isOpen: true, pending: false })).toBe(
      "close",
    );
  });

  it("holds the form open while a create request is pending", () => {
    expect(resolveBoardAddObjectEscapeAction({ key: "Escape", isOpen: true, pending: true })).toBe(
      "hold",
    );
  });

  it("defers to the board overlay when the form is closed or another key is pressed", () => {
    expect(
      resolveBoardAddObjectEscapeAction({ key: "Escape", isOpen: false, pending: false }),
    ).toBe("ignore");
    expect(resolveBoardAddObjectEscapeAction({ key: "Enter", isOpen: true, pending: false })).toBe(
      "ignore",
    );
  });
});
