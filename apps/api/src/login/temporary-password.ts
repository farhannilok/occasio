import { type ExecutionContext, SetMetadata } from "@nestjs/common";
import type { Reflector } from "@nestjs/core";
import { ApiException } from "@/errors/api-exception.js";

const WORKS_WITH_TEMPORARY_PASSWORD = "worksWithTemporaryPassword";

/** For the few routes needed to choose a password of your own. */
export const WorksWithTemporaryPassword = () => SetMetadata(WORKS_WITH_TEMPORARY_PASSWORD, true);

/** Someone else knows a temporary password, so it opens nothing but the routes above. */
export function requireEarlyRoute(reflector: Reflector, context: ExecutionContext): void {
  const isEarlyRoute = reflector.get<boolean | undefined>(
    WORKS_WITH_TEMPORARY_PASSWORD,
    context.getHandler(),
  );
  if (!isEarlyRoute) throw new ApiException("PASSWORD_CHANGE_NEEDED");
}
