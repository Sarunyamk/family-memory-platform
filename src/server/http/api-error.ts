export type ApiFieldError = {
  field: string;
  code: string;
};

export type ApiErrorOptions = {
  status: number;
  code: string;
  message: string;
  fieldErrors?: ApiFieldError[];
  details?: Record<string, unknown>;
  retryable?: boolean;
  retryAfterSeconds?: number;
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors?: ApiFieldError[];
  readonly details?: Record<string, unknown>;
  readonly retryable?: boolean;
  readonly retryAfterSeconds?: number;

  constructor(options: ApiErrorOptions) {
    super(options.message);
    this.name = "ApiError";
    this.status = options.status;
    this.code = options.code;
    this.fieldErrors = options.fieldErrors;
    this.details = options.details;
    this.retryable = options.retryable;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }
}
