import { HttpException, HttpStatus } from "@nestjs/common";
import type { ApiError, ErrorCode } from "@occasio/contracts";

const STATUS_BY_CODE: Record<ErrorCode, HttpStatus> = {
  ACCOUNT_LOCKED: HttpStatus.TOO_MANY_REQUESTS,
  ALREADY_PAID: HttpStatus.CONFLICT,
  CODE_INCORRECT: HttpStatus.UNAUTHORIZED,
  CREDENTIALS_INCORRECT: HttpStatus.UNAUTHORIZED,
  DETAILS_MISSING: HttpStatus.CONFLICT,
  EVENT_NEEDS_TICKET: HttpStatus.CONFLICT,
  FORBIDDEN: HttpStatus.FORBIDDEN,
  IMAGE_INVALID: HttpStatus.BAD_REQUEST,
  IMAGE_TOO_LARGE: HttpStatus.PAYLOAD_TOO_LARGE,
  INTERNAL_ERROR: HttpStatus.INTERNAL_SERVER_ERROR,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  ORGANIZATION_UNAVAILABLE: HttpStatus.NOT_FOUND,
  PAYMENT_UNAVAILABLE: HttpStatus.SERVICE_UNAVAILABLE,
  REGISTRATION_CLOSED: HttpStatus.CONFLICT,
  RESERVATION_EXPIRED: HttpStatus.CONFLICT,
  SLUG_TAKEN: HttpStatus.CONFLICT,
  SOLD_OUT: HttpStatus.CONFLICT,
  TICKET_LIMIT_REACHED: HttpStatus.CONFLICT,
  TOO_MANY_REQUESTS: HttpStatus.TOO_MANY_REQUESTS,
  UNAUTHENTICATED: HttpStatus.UNAUTHORIZED,
  VALIDATION_FAILED: HttpStatus.BAD_REQUEST,
};

/** The one way our own code reports a problem: throw new ApiException("NOT_FOUND"). */
export class ApiException extends HttpException {
  constructor(code: ErrorCode, retryAfterSeconds?: number) {
    const body: ApiError = { code, retryAfterSeconds };
    super(body, STATUS_BY_CODE[code]);
  }
}
