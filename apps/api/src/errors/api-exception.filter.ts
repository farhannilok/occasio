import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Response } from "express";
import { ApiException } from "./api-exception.js";

/**
 * Turns every failure into the same small { code } reply. Unexpected errors are
 * logged in full for us, while the visitor sees nothing about how the system works.
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const exception = this.toApiException(error);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(exception.getStatus())
      .json(exception.getResponse());
  }

  private toApiException(error: unknown): ApiException {
    if (error instanceof ApiException) return error;

    // Raised by the framework itself: an unknown address, or a body it cannot read.
    if (error instanceof HttpException) {
      const status = error.getStatus();
      if (status === HttpStatus.NOT_FOUND) return new ApiException("NOT_FOUND");
      if (status < HttpStatus.INTERNAL_SERVER_ERROR) return new ApiException("VALIDATION_FAILED");
    }

    this.logger.error(error);
    return new ApiException("INTERNAL_ERROR");
  }
}
