import { Controller, Get } from "@nestjs/common";

/** Lets the hosting service see that the API is running. */
@Controller("health")
export class HealthController {
  @Get()
  check() {
    return { status: "ok" };
  }
}
