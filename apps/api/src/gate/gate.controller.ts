import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  StreamableFile,
  UseGuards,
} from "@nestjs/common";
import {
  type FindTicket,
  findTicketSchema,
  type GateAction,
  type GateCounts,
  type GateTicket,
  gateActionSchema,
} from "@occasio/contracts";
import { z } from "zod";
import type { Actor } from "@/activity/activity-log.js";
import { ZodPipe } from "@/http/zod-pipe.js";
import { RateLimit } from "@/login/rate-limit.js";
import { OrganizationGuard, OrganizationId } from "@/organization/organization.guard.js";
import { CurrentActor, RequirePermission, StaffGuard } from "@/staff/staff.guard.js";
import { GateService } from "./gate.service.js";

const ID = new ZodPipe(z.uuid());
const ACTION = new ZodPipe(gateActionSchema);

@Controller("staff/gate")
@UseGuards(OrganizationGuard, StaffGuard)
export class GateController {
  constructor(
    @Inject(GateService) private readonly gateService: GateService,
    @Inject(RateLimit) private readonly rateLimit: RateLimit,
  ) {}

  @Get("events/:eventId")
  @RequirePermission("tickets.check_in")
  count(
    @OrganizationId() organizationId: string,
    @Param("eventId", ID) eventId: string,
  ): Promise<GateCounts> {
    return this.gateService.count(organizationId, eventId);
  }

  /** Not a GET, because web addresses end up in logs and the code opens the gate. */
  @Post("find")
  @HttpCode(HttpStatus.OK)
  @RequirePermission("tickets.check_in")
  async find(
    @CurrentActor() { organizationId, staffId }: Actor,
    @Body(new ZodPipe(findTicketSchema)) input: FindTicket,
  ): Promise<GateTicket> {
    // Far more than one person can scan, and far too few to guess a code.
    await this.rateLimit.use({
      name: "gate-find",
      subject: staffId,
      max: 120,
      windowSeconds: 60,
    });
    return this.gateService.find(organizationId, input);
  }

  @Put("tickets/:ticketId/entry")
  @RequirePermission("tickets.check_in")
  enter(
    @CurrentActor() actor: Actor,
    @Param("ticketId", ID) ticketId: string,
    @Body(ACTION) { attemptId }: GateAction,
  ): Promise<GateTicket> {
    return this.gateService.enter(actor, ticketId, attemptId);
  }

  @Delete("tickets/:ticketId/entry")
  @RequirePermission("tickets.check_in")
  undoEntry(
    @CurrentActor() actor: Actor,
    @Param("ticketId", ID) ticketId: string,
  ): Promise<GateTicket> {
    return this.gateService.undoEntry(actor, ticketId);
  }

  @Put("tickets/:ticketId/goodies")
  @RequirePermission("tickets.check_in")
  giveGoodies(
    @CurrentActor() actor: Actor,
    @Param("ticketId", ID) ticketId: string,
    @Body(ACTION) { attemptId }: GateAction,
  ): Promise<GateTicket> {
    return this.gateService.giveGoodies(actor, ticketId, attemptId);
  }

  @Delete("tickets/:ticketId/goodies")
  @RequirePermission("tickets.check_in")
  undoGoodies(
    @CurrentActor() actor: Actor,
    @Param("ticketId", ID) ticketId: string,
  ): Promise<GateTicket> {
    return this.gateService.undoGoodies(actor, ticketId);
  }

  @Get("tickets/:ticketId/photo")
  @RequirePermission("tickets.check_in")
  @Header("Cache-Control", "private, no-store")
  async readPhoto(
    @OrganizationId() organizationId: string,
    @Param("ticketId", ID) ticketId: string,
  ): Promise<StreamableFile> {
    const photo = await this.gateService.readPhoto(organizationId, ticketId);
    return new StreamableFile(photo, { type: "image/webp" });
  }
}
