export function createUserExportArtifactKey(params: {
  actorUserId: string;
  exportId: string;
}): string {
  return `exports/user/${params.actorUserId}/${params.exportId}/export.zip`;
}

export function createFamilyExportArtifactKey(params: {
  familyId: string;
  exportId: string;
}): string {
  return `exports/family/${params.familyId}/${params.exportId}/export.zip`;
}

export function createTreeExportArtifactKey(params: {
  familyId: string;
  exportId: string;
}): string {
  return `exports/family/${params.familyId}/${params.exportId}/tree.pdf`;
}
