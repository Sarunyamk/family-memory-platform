import type { Capability as PrismaCapability } from "@/generated/prisma/client";
import type { CapabilityName } from "@/domain/constants/capabilities";

const TO_PRISMA: Record<CapabilityName, PrismaCapability> = {
  "graph.manage": "graphManage",
  "tree.root.manage": "treeRootManage",
  "group.manage": "groupManage",
  "board.manage_all": "boardManageAll",
  "quota.manage": "quotaManage",
  "export.family": "exportFamily",
  "audit.read": "auditRead",
};

const FROM_PRISMA: Record<PrismaCapability, CapabilityName> = {
  graphManage: "graph.manage",
  treeRootManage: "tree.root.manage",
  groupManage: "group.manage",
  boardManageAll: "board.manage_all",
  quotaManage: "quota.manage",
  exportFamily: "export.family",
  auditRead: "audit.read",
};

export function toPrismaCapability(capability: CapabilityName): PrismaCapability {
  return TO_PRISMA[capability];
}

export function fromPrismaCapability(capability: PrismaCapability): CapabilityName {
  return FROM_PRISMA[capability];
}
