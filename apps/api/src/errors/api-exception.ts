import { HttpException, HttpStatus } from "@nestjs/common";
import type { ApiError, ErrorCode } from "@occasio/contracts";

const STATUS_BY_CODE: Record<ErrorCode, HttpStatus> = {
  ACCOUNT_LOCKED: HttpStatus.TOO_MANY_REQUESTS,
  ALREADY_ENTERED: HttpStatus.CONFLICT,
  ALREADY_PAID: HttpStatus.CONFLICT,
  CODE_INCORRECT: HttpStatus.UNAUTHORIZED,
  CONNECTION_FAILED: HttpStatus.SERVICE_UNAVAILABLE,
  CREDENTIALS_INCORRECT: HttpStatus.UNAUTHORIZED,
  DETAILS_MISSING: HttpStatus.CONFLICT,
  EMAIL_TAKEN: HttpStatus.CONFLICT,
  EVENT_NEEDS_TICKET: HttpStatus.CONFLICT,
  FORBIDDEN: HttpStatus.FORBIDDEN,
  GOODIES_ALREADY_GIVEN: HttpStatus.CONFLICT,
  IMAGE_INVALID: HttpStatus.BAD_REQUEST,
  IMAGE_TOO_LARGE: HttpStatus.PAYLOAD_TOO_LARGE,
  INTERNAL_ERROR: HttpStatus.INTERNAL_SERVER_ERROR,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  ORGANIZATION_UNAVAILABLE: HttpStatus.NOT_FOUND,
  PASSWORD_CHANGE_NEEDED: HttpStatus.FORBIDDEN,
  PASSWORD_INCORRECT: HttpStatus.UNAUTHORIZED,
  PAYMENT_UNAVAILABLE: HttpStatus.SERVICE_UNAVAILABLE,
  PHONE_TAKEN: HttpStatus.CONFLICT,
  PHOTO_LOCKED: HttpStatus.CONFLICT,
  REGISTRATION_CLOSED: HttpStatus.CONFLICT,
  RESERVATION_EXPIRED: HttpStatus.CONFLICT,
  SLUG_TAKEN: HttpStatus.CONFLICT,
  SOLD_OUT: HttpStatus.CONFLICT,
  TICKET_FOR_OTHER_EVENT: HttpStatus.CONFLICT,
  TICKET_LIMIT_REACHED: HttpStatus.CONFLICT,
  TICKET_UNKNOWN: HttpStatus.NOT_FOUND,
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
