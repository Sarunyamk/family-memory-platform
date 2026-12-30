/** Response view for GET .../boards/{boardId}/commands/{commandId}. */
export type BoardCommandResultView = {
  commandId: string;
  action: string;
  status: number;
  result: unknown;
  expiresAt: string;
};
