"use client";

import type { FormEvent } from "react";
import { useState } from "react";

/** Preview-only submit handling: prevents navigation and shows a demo notice. */
export function usePreviewFormSubmit() {
  const [showNotice, setShowNotice] = useState(false);
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setShowNotice(true);
  }
  return { showNotice, handleSubmit };
}
