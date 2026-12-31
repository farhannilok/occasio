import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Inject,
  Injectable,
} from "@nestjs/common";
import type { StaffProfile } from "@occasio/contracts";
import { ApiException } from "@/errors/api-exception.js";
import { Sessions } from "@/login/sessions.js";
import type { OrganizationRequest } from "@/organization/organization.guard.js";
import { StaffService } from "./staff.service.js";

type StaffRequest = OrganizationRequest & { staff: StaffProfile };

/** Use after OrganizationGuard: @UseGuards(OrganizationGuard, StaffGuard). */
@Injectable()
export class StaffGuard implements CanActivate {
  constructor(
    @Inject(Sessions) private readonly sessions: Sessions,
    @Inject(StaffService) private readonly staffService: StaffService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<StaffRequest>();
    const session = await this.sessions.read("staff", request);
    // Read again on every request, so removing someone's access works immediately.
    const staff =
      session && (await this.staffService.findById(session.organizationId, session.personId));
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
