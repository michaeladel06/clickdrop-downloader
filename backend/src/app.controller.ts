import { Controller, Get, VERSION_NEUTRAL } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { Public } from "./common/decorators/public.decorator";

@ApiTags("Root")
@Controller({ version: VERSION_NEUTRAL })
export class AppController {
  @Public()
  @SkipThrottle()
  @Get()
  @ApiOperation({ summary: "Root endpoint returning service status" })
  root() {
    return {
      status: "ok",
      name: "ClickDrop API",
      version: "2.0.0",
      health: "/v2/health",
      docs: "/docs",
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @SkipThrottle()
  @Get("health")
  @ApiOperation({ summary: "Short health ping" })
  health() {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
    };
  }
}
