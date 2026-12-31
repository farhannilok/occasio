import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Inject,
  Injectable,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Permission, StaffProfile } from "@occasio/contracts";
import type { Actor } from "@/activity/activity-log.js";
import { ApiException } from "@/errors/api-exception.js";
import { Sessions } from "@/login/sessions.js";
import type { OrganizationRequest } from "@/organization/organization.guard.js";
import { StaffService } from "./staff.service.js";

type StaffRequest = OrganizationRequest & { staff: StaffProfile };

const PERMISSION = "permission";
const WORKS_WITH_TEMPORARY_PASSWORD = "worksWithTemporaryPassword";

/** Lets only staff with this permission use a route. Works together with StaffGuard. */
export const RequirePermission = (permission: Permission) => SetMetadata(PERMISSION, permission);

/** For the few routes needed to choose a password of your own. */
export const WorksWithTemporaryPassword = () => SetMetadata(WORKS_WITH_TEMPORARY_PASSWORD, true);

/** Use after OrganizationGuard: @UseGuards(OrganizationGuard, StaffGuard). */
@Injectable()
export class StaffGuard implements CanActivate {
  constructor(
    @Inject(Sessions) private readonly sessions: Sessions,
    @Inject(StaffService) private readonly staffService: StaffService,
    @Inject(Reflector) private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<StaffRequest>();
    const session = await this.sessions.read("staff", request);
    // Read again on every request, so removing someone's access works immediately.
    const staff =
      session &&
      (await this.staffService.findBySession(
        session.organizationId,
        session.personId,
        session.loginVersion,
      ));
    if (!staff) throw new ApiException("UNAUTHENTICATED");

    // Whoever created the account knows its temporary password, so it opens nothing yet.
    const isAllowedEarly = this.reflector.get<boolean | undefined>(
      WORKS_WITH_TEMPORARY_PASSWORD,
      context.getHandler(),
    );
    if (staff.mustChangePassword && !isAllowedEarly) {
      throw new ApiException("PASSWORD_CHANGE_NEEDED");
    }

    const required = this.reflector.get<Permission | undefined>(PERMISSION, context.getHandler());
    if (required && !staff.permissions.includes(required)) throw new ApiException("FORBIDDEN");
    request.staff = staff;
    return true;
  }
}

/** Gives a controller the staff member found by StaffGuard. */
export const CurrentStaff = createParamDecorator(
  (_data: unknown, context: ExecutionContext): StaffProfile =>
    context.switchToHttp().getRequest<StaffRequest>().staff,
);

/** Gives a controller what it needs to record who made a change. */
export const CurrentActor = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const { organizationId, staff } = context.switchToHttp().getRequest<StaffRequest>();
  return { organizationId, staffId: staff.id } satisfies Actor;
});
