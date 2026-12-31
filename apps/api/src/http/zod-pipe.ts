import { Injectable, type PipeTransform } from "@nestjs/common";
import type { ZodType } from "zod";
import { ApiException } from "@/errors/api-exception.js";

/** Checks a request body against its contract: @Body(new ZodPipe(passwordLoginSchema)). */
@Injectable()
export class ZodPipe<Output> implements PipeTransform<unknown, Output> {
  constructor(private readonly schema: ZodType<Output>) {}

  transform(input: unknown): Output {
    const result = this.schema.safeParse(input);
    if (!result.success) throw new ApiException("VALIDATION_FAILED");
    return result.data;
  }
}
