import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common";
import { type FinishDemoPayment, finishDemoPaymentSchema } from "@occasio/contracts";
import { z } from "zod";
import { CurrentGuestActor, GuestGuard } from "@/guest/guest.guard.js";
import { ZodPipe } from "@/http/zod-pipe.js";
import { OrganizationGuard } from "@/organization/organization.guard.js";
import type { GuestActor } from "@/registration/registration.service.js";
import { PaymentService } from "./payment.service.js";

/** Only works while DEMO_PAYMENTS is on, which the API refuses in production. */
@Controller("demo-payments")
@UseGuards(OrganizationGuard, GuestGuard)
export class DemoPaymentController {
  constructor(@Inject(PaymentService) private readonly paymentService: PaymentService) {}

  @Post(":paymentId")
  @HttpCode(HttpStatus.NO_CONTENT)
  finish(
    @CurrentGuestActor() actor: GuestActor,
    @Param("paymentId", new ZodPipe(z.uuid())) paymentId: string,
    @Body(new ZodPipe(finishDemoPaymentSchema)) { isSuccessful }: FinishDemoPayment,
  ): Promise<void> {
    return this.paymentService.finishDemo(actor, paymentId, isSuccessful);
  }
}
