import { Controller, Get, Inject, Param, UseGuards } from "@nestjs/common";
import type { EventStatistics, StaffProfile } from "@occasio/contracts";
import { z } from "zod";
import { ZodPipe } from "@/http/zod-pipe.js";
import { OrganizationGuard, OrganizationId } from "@/organization/organization.guard.js";
import { CurrentStaff, RequirePermission, StaffGuard } from "@/staff/staff.guard.js";
import { StatisticsService } from "./statistics.service.js";

@Controller("staff/events/:eventId/statistics")
@UseGuards(OrganizationGuard, StaffGuard)
export class StatisticsController {
  constructor(@Inject(StatisticsService) private readonly statisticsService: StatisticsService) {}

  @Get()
  @RequirePermission("registrations.view")
  read(
    @OrganizationId() organizationId: string,
    @CurrentStaff() staff: StaffProfile,
    @Param("eventId", new ZodPipe(z.uuid())) eventId: string,
  ): Promise<EventStatistics> {
    return this.statisticsService.read(organizationId, staff, eventId);
  }
}
