import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Inject,
  Injectable,
} from "@nestjs/common";
import type { GuestProfile } from "@occasio/contracts";
import { ApiException } from "@/errors/api-exception.js";
import { Sessions } from "@/login/sessions.js";
import type { OrganizationRequest } from "@/organization/organization.guard.js";
import type { GuestActor } from "@/registration/registration.service.js";
import { GuestService } from "./guest.service.js";

type GuestRequest = OrganizationRequest & { guest: GuestProfile };

/** Use after OrganizationGuard: @UseGuards(OrganizationGuard, GuestGuard). */
@Injectable()
export class GuestGuard implements CanActivate {
  constructor(
    @Inject(Sessions) private readonly sessions: Sessions,
    @Inject(GuestService) private readonly guestService: GuestService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<GuestRequest>();
    const session = await this.sessions.read("guest", request);
    const guest =
      session && (await this.guestService.findById(request.organizationId, session.personId));
    if (!guest) throw new ApiException("UNAUTHENTICATED");
    request.guest = guest;
    return true;
  }
}

/** Gives a controller the guest found by GuestGuard. */
export const CurrentGuest = createParamDecorator(
  (_data: unknown, context: ExecutionContext): GuestProfile =>
    context.switchToHttp().getRequest<GuestRequest>().guest,
);

/** Gives a controller what it needs to act for the logged-in guest. */
export const CurrentGuestActor = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => {
    const { organizationId, guest } = context.switchToHttp().getRequest<GuestRequest>();
    return { organizationId, guestId: guest.id } satisfies GuestActor;
  },
);
