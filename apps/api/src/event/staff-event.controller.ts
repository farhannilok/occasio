import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  type CreateEvent,
  createEventSchema,
  type Event,
  type EventDetails,
  type EventImageKind,
  type EventWithTickets,
  eventDetailsSchema,
  eventImageKindSchema,
  type RequestedDetails,
  requestedDetailsSchema,
  type SetEventStatus,
  type SetRegistrationDeadline,
  setEventStatusSchema,
  setRegistrationDeadlineSchema,
  type TicketType,
  type TicketTypeDetails,
  ticketTypeDetailsSchema,
} from "@occasio/contracts";
import type { Request } from "express";
import { z } from "zod";
import type { Actor } from "@/activity/activity-log.js";
import { ZodPipe } from "@/http/zod-pipe.js";
import { readImageBody } from "@/image/read-image-body.js";
import { OrganizationGuard, OrganizationId } from "@/organization/organization.guard.js";
import { CurrentActor, RequirePermission, StaffGuard } from "@/staff/staff.guard.js";
import { EventService } from "./event.service.js";
import { EventImageService } from "./event-image.service.js";

const ID = new ZodPipe(z.uuid());
const IMAGE_KIND = new ZodPipe(eventImageKindSchema);

/** Any staff member may look. Changing something needs the permission named above it. */
@Controller("staff/events")
@UseGuards(OrganizationGuard, StaffGuard)
export class StaffEventController {
  constructor(
    @Inject(EventService) private readonly eventService: EventService,
    @Inject(EventImageService) private readonly eventImageService: EventImageService,
  ) {}

  @Get()
  list(@OrganizationId() organizationId: string): Promise<Event[]> {
    return this.eventService.listAll(organizationId);
  }

  @Get(":eventId")
  read(
    @OrganizationId() organizationId: string,
    @Param("eventId", ID) eventId: string,
  ): Promise<EventWithTickets> {
    return this.eventService.findById(organizationId, eventId);
  }

  @Post()
  @RequirePermission("events.manage")
  create(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(createEventSchema)) input: CreateEvent,
  ): Promise<Event> {
    return this.eventService.create(actor, input);
  }

  @Put(":eventId")
  @RequirePermission("events.manage")
  update(
    @CurrentActor() actor: Actor,
    @Param("eventId", ID) eventId: string,
    @Body(new ZodPipe(eventDetailsSchema)) input: EventDetails,
  ): Promise<Event> {
    return this.eventService.update(actor, eventId, input);
  }

  @Put(":eventId/status")
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission("events.manage")
  setStatus(
    @CurrentActor() actor: Actor,
    @Param("eventId", ID) eventId: string,
    @Body(new ZodPipe(setEventStatusSchema)) input: SetEventStatus,
  ): Promise<void> {
    return this.eventService.setStatus(actor, eventId, input);
  }

  @Put(":eventId/registration-deadline")
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission("countdown.manage")
  setRegistrationDeadline(
    @CurrentActor() actor: Actor,
    @Param("eventId", ID) eventId: string,
    @Body(new ZodPipe(setRegistrationDeadlineSchema)) input: SetRegistrationDeadline,
  ): Promise<void> {
    return this.eventService.setRegistrationDeadline(actor, eventId, input);
  }

  @Put(":eventId/requested-details")
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission("events.manage")
  setRequestedDetails(
    @CurrentActor() actor: Actor,
    @Param("eventId", ID) eventId: string,
    @Body(new ZodPipe(requestedDetailsSchema)) input: RequestedDetails,
  ): Promise<void> {
    return this.eventService.setRequestedDetails(actor, eventId, input);
  }

  /** The request body is the picture itself. */
  @Put(":eventId/images/:kind")
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission("events.manage")
  async setImage(
    @CurrentActor() actor: Actor,
    @Param("eventId", ID) eventId: string,
    @Param("kind", IMAGE_KIND) kind: EventImageKind,
    @Req() request: Request,
  ): Promise<void> {
    await this.eventImageService.set(actor, eventId, kind, await readImageBody(request));
  }

  @Delete(":eventId/images/:kind")
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission("events.manage")
  removeImage(
    @CurrentActor() actor: Actor,
    @Param("eventId", ID) eventId: string,
    @Param("kind", IMAGE_KIND) kind: EventImageKind,
  ): Promise<void> {
    return this.eventImageService.remove(actor, eventId, kind);
  }

  @Post(":eventId/ticket-types")
  @RequirePermission("events.manage")
  addTicketType(
    @CurrentActor() actor: Actor,
    @Param("eventId", ID) eventId: string,
    @Body(new ZodPipe(ticketTypeDetailsSchema)) input: TicketTypeDetails,
  ): Promise<TicketType> {
    return this.eventService.addTicketType(actor, eventId, input);
  }

  @Put("ticket-types/:ticketTypeId")
  @RequirePermission("events.manage")
  updateTicketType(
    @CurrentActor() actor: Actor,
    @Param("ticketTypeId", ID) ticketTypeId: string,
    @Body(new ZodPipe(ticketTypeDetailsSchema)) input: TicketTypeDetails,
  ): Promise<TicketType> {
    return this.eventService.updateTicketType(actor, ticketTypeId, input);
  }
}
