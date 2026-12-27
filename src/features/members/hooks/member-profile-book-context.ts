"use client";

import { createContext } from "react";

export type MemberProfileBookHandoffController = {
  requestLifeBookOpen: (sourceElement: HTMLElement | null) => boolean;
  registerLifeBookOpen: (openLifeBook: (() => void) | null) => void;
};

export const MemberProfileBookContext = createContext<MemberProfileBookHandoffController | null>(
  null,
);
