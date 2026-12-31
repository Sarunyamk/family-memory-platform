export type AccountSessionView = {
  id: string;
  createdAt: string;
  expiresAt: string;
  lastUsedAt: string | null;
  rememberDevice: boolean;
  current: boolean;
};

export type AccountSessionListData = {
  sessions: AccountSessionView[];
};
