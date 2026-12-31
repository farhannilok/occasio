import { Controller, Get, Inject, Param, UseGuards } from "@nestjs/common";
import type { Event, EventWithTickets } from "@occasio/contracts";
import { OrganizationGuard, OrganizationId } from "@/organization/organization.guard.js";
import { EventService } from "./event.service.js";

/** What any visitor may see. */
@Controller("events")
@UseGuards(OrganizationGuard)
export class EventController {
  constructor(@Inject(EventService) private readonly eventService: EventService) {}

  @Get()
  list(@OrganizationId() organizationId: string): Promise<Event[]> {
    return this.eventService.listPublished(organizationId);
  }

  @Get(":slug")
  read(
    @OrganizationId() organizationId: string,
    @Param("slug") slug: string,
  ): Promise<EventWithTickets> {
    return this.eventService.findPublished(organizationId, slug);
  }
}
