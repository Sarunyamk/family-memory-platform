export function createUserExportArtifactKey(params: {
  actorUserId: string;
  exportId: string;
}): string {
  return `exports/user/${params.actorUserId}/${params.exportId}/export.zip`;
}
