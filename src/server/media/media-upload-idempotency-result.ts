export function redactMediaUploadResultForReplay(data: unknown): unknown {
  if (!data || typeof data !== "object" || Array.isArray(data)) return data;
  const record = data as Record<string, unknown>;
  const { uploadAuthorization: _uploadAuthorization, ...safe } = record;
  void _uploadAuthorization;
  return safe;
}
