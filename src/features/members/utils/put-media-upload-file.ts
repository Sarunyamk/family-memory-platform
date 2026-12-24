/** Uploads the selected file bytes directly to the short-lived signed PUT URL. */
export async function putMediaUploadFile(params: {
  url: string;
  method: "PUT";
  headers: Record<string, string>;
  file: File;
}): Promise<boolean> {
  try {
    const response = await fetch(params.url, {
      method: params.method,
      headers: {
        ...params.headers,
        ...(params.file.type ? { "Content-Type": params.file.type } : {}),
      },
      body: params.file,
    });
    return response.ok;
  } catch {
    return false;
  }
}
