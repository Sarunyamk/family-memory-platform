"use client";

import { createContext } from "react";
import type { useMemoryLikeControl } from "./use-memory-like-control";

export type MemoryLikeController = ReturnType<typeof useMemoryLikeControl>;

export const MemoryLikeContext = createContext<MemoryLikeController | null>(null);
