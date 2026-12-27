"use client";

import type { ReactNode } from "react";
import { MemoryLikeContext } from "../hooks/memory-like-context";
import { useMemoryLikeControl } from "../hooks/use-memory-like-control";
import type { MemoryLikeStateView } from "../types";

export type MemoryLikeProviderProps = {
  familyId: string;
  memoryId: string;
  initialLikes: MemoryLikeStateView | null;
  canToggle: boolean;
  children: ReactNode;
};

function ActiveMemoryLikeProvider({
  familyId,
  memoryId,
  initialLikes,
  canToggle,
  children,
}: Omit<MemoryLikeProviderProps, "initialLikes"> & { initialLikes: MemoryLikeStateView }) {
  const control = useMemoryLikeControl({ familyId, memoryId, initialLikes, canToggle });
  return <MemoryLikeContext.Provider value={control}>{children}</MemoryLikeContext.Provider>;
}

/**
 * Shares one Like state between the detail Like section and the closing card
 * so both controls stay in sync and bloom only after server confirmation.
 */
export function MemoryLikeProvider(props: MemoryLikeProviderProps) {
  return props.initialLikes ? (
    <ActiveMemoryLikeProvider
      familyId={props.familyId}
      memoryId={props.memoryId}
      initialLikes={props.initialLikes}
      canToggle={props.canToggle}
    >
      {props.children}
    </ActiveMemoryLikeProvider>
  ) : (
    <MemoryLikeContext.Provider value={null}>{props.children}</MemoryLikeContext.Provider>
  );
}
