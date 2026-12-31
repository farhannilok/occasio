import { Body, Controller, Get, Inject, Param, Post, UseGuards } from "@nestjs/common";
import {
  type Register,
  type Registration,
  registerSchema,
  type StartedPayment,
  type StartPayment,
  startPaymentSchema,
} from "@occasio/contracts";
import { z } from "zod";
import { CurrentGuestActor, GuestGuard } from "@/guest/guest.guard.js";
import { ZodPipe } from "@/http/zod-pipe.js";
import { RateLimit } from "@/login/rate-limit.js";
import { OrganizationGuard } from "@/organization/organization.guard.js";
import { PaymentService } from "@/payment/payment.service.js";
import { type GuestActor, RegistrationService } from "./registration.service.js";

const ID = new ZodPipe(z.uuid());
const ONE_HOUR_SECONDS = 60 * 60;

/** Everything here belongs to the logged-in guest and is invisible to all others. */
@Controller()
@UseGuards(OrganizationGuard, GuestGuard)
export class RegistrationController {
  constructor(
    @Inject(RegistrationService) private readonly registrationService: RegistrationService,
    @Inject(PaymentService) private readonly paymentService: PaymentService,
    @Inject(RateLimit) private readonly rateLimit: RateLimit,
  ) {}

  @Post("events/:slug/registration")
  async register(
    @CurrentGuestActor() actor: GuestActor,
    @Param("slug") slug: string,
    @Body(new ZodPipe(registerSchema)) input: Register,
  ): Promise<Registration> {
    await this.limit("register", actor, 20);
    return this.registrationService.register(actor, slug, input);
  }

  @Get("registrations")
  list(@CurrentGuestActor() actor: GuestActor): Promise<Registration[]> {
    return this.registrationService.listOwn(actor);
  }

  @Get("registrations/:registrationId")
  read(
    @CurrentGuestActor() actor: GuestActor,
    @Param("registrationId", ID) registrationId: string,
  ): Promise<Registration> {
    return this.registrationService.findOwn(actor, registrationId);
  }

  @Post("registrations/:registrationId/payments")
  async startPayment(
    @CurrentGuestActor() actor: GuestActor,
    @Param("registrationId", ID) registrationId: string,
    @Body(new ZodPipe(startPaymentSchema)) input: StartPayment,
  ): Promise<StartedPayment> {
    await this.limit("payment", actor, 30);
    return this.paymentService.start(actor, registrationId, input);
  }

  private limit(name: string, { guestId }: GuestActor, max: number): Promise<void> {
    return this.rateLimit.use({ name, subject: guestId, max, windowSeconds: ONE_HOUR_SECONDS });
  }
}
