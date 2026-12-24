"use client";

import { useState } from "react";

/** Local-only show/hide state for a passphrase field (not persisted). */
export function usePassphraseVisibility() {
  const [visible, setVisible] = useState(false);
  function toggle(): void {
    setVisible((current) => !current);
  }
  return {
    visible,
    inputType: visible ? "text" : "password",
    toggleText: visible ? "ซ่อน" : "แสดง",
    toggleLabel: visible ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน",
    toggle,
  };
}
