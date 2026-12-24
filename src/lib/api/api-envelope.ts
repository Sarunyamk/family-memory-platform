export type ApiFieldError = {
  field: string;
  code: string;
};

export type ApiErrorPayload = {
  code: string;
  message: string;
  fieldErrors?: ApiFieldError[];
  retryable?: boolean;
  retryAfterSeconds?: number;
  details?: Record<string, unknown>;
};

export type ApiSuccessEnvelope<T> = {
  ok: true;
  data: T;
  requestId: string;
};

export type ApiErrorEnvelope = {
  ok: false;
  error: ApiErrorPayload;
  requestId: string;
};

export type ApiEnvelope<T> = ApiSuccessEnvelope<T> | ApiErrorEnvelope;
