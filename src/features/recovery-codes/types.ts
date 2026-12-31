export type AccountRecoveryCodesStatus = {
  activeCount: number;
  latestBatchCreatedAt: string | null;
};

export type IssuedRecoveryCodesResult = {
  recoveryCodes?: string[];
  count: number;
  createdAt: string;
};

export type IssuedRecoveryCodesData = {
  recoveryCodes: string[];
  count: number;
  createdAt: string;
};

export type RecoveryCodesErrorNotice = {
  kind: "reauth" | "unauthenticated" | "error";
  title: string;
  message: string;
};
