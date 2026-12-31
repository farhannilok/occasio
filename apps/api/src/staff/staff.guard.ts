import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Inject,
  Injectable,
} from "@nestjs/common";
import type { StaffProfile } from "@occasio/contracts";
import { ApiException } from "@/errors/api-exception.js";
import type { OrganizationRequest } from "@/organization/organization.guard.js";
import { StaffService } from "./staff.service.js";
import { StaffSessions } from "./staff-sessions.js";

type StaffRequest = OrganizationRequest & { staff: StaffProfile };

/** Use after OrganizationGuard: @UseGuards(OrganizationGuard, StaffGuard). */
@Injectable()
export class StaffGuard implements CanActivate {
  constructor(
    @Inject(StaffSessions) private readonly sessions: StaffSessions,
    @Inject(StaffService) private readonly staffService: StaffService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<StaffRequest>();
    const session = await this.sessions.read(request);
    // A login for one organization is worth nothing at another one's address.
    if (!session || session.organizationId !== request.organizationId) {
      throw new ApiException("UNAUTHENTICATED");
    }

    // Read again on every request, so removing someone's access works immediately.
    const staff = await this.staffService.findById(session.organizationId, session.staffId);
    if (!staff) throw new ApiException("UNAUTHENTICATED");
    request.staff = staff;
    return true;
  }
}

/** Gives a controller the staff member found by StaffGuard. */
export const CurrentStaff = createParamDecorator(
  (_data: unknown, context: ExecutionContext): StaffProfile =>
    context.switchToHttp().getRequest<StaffRequest>().staff,
);
