import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  ParseUUIDPipe,
  UseGuards,
} from "@nestjs/common";

import { LeadIntegrationsService } from "./lead-integrations.service";
import { CreateLeadIntegrationDto, UpdateLeadIntegrationDto } from "../../../common/dto/lead-integrations.dto";
import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard";


@Controller("integrations")
@UseGuards(JwtAuthGuard)
export class LeadIntegrationsController {
  constructor(
    private readonly integrationsService: LeadIntegrationsService,
  ) {}

  @Post()
  create(@Body() dto: CreateLeadIntegrationDto) {
    return this.integrationsService.create(dto);
  }

  @Get()
  findAll() {
    return this.integrationsService.findAll();
  }

  @Get(":id")
  findById(@Param("id", ParseUUIDPipe) id: string) {
    return this.integrationsService.findById(id);
  }

  @Patch(":id")
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateLeadIntegrationDto,
  ) {
    return this.integrationsService.update(id, dto);
  }

  @Patch(":id/status")
  updateStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Body("status") status: "ACTIVE" | "INACTIVE",
  ) {
    return this.integrationsService.updateStatus(id, status);
  }
}