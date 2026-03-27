export enum ErrorCode {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR = 'AUTHORIZATION_ERROR',
  RATE_LIMIT_ERROR = 'RATE_LIMIT_ERROR',
  NOT_FOUND = 'NOT_FOUND',
  NETWORK_ERROR = 'NETWORK_ERROR',
  CARRIER_ERROR = 'CARRIER_ERROR',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
}

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    public readonly message: string,
    public readonly statusCode: number = 500,
    public readonly details?: any
  ) {
    super(message);
    this.name = this.constructor.name;
    // @ts-ignore
    if (Error.captureStackTrace) {
      // @ts-ignore
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(ErrorCode.VALIDATION_ERROR, message, 400, details);
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string, details?: any) {
    super(ErrorCode.AUTHENTICATION_ERROR, message, 401, details);
  }
}

export class RateLimitError extends AppError {
  constructor(message: string, details?: any) {
    super(ErrorCode.RATE_LIMIT_ERROR, message, 429, details);
  }
}

export class TimeoutError extends AppError {
  constructor(message: string, details?: any) {
    super(ErrorCode.TIMEOUT_ERROR, message, 408, details);
  }
}

export class ProviderError extends AppError {
  constructor(providerName: string, message: string, statusCode: number = 500, details?: any) {
    super(ErrorCode.CARRIER_ERROR, `[${providerName}] ${message}`, statusCode, details);
  }
}
