
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";

import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PackagesService } from "./packages.service";

import {
  ApplyItineraryTemplateDto,
  AssignPackageItineraryDaysDto,
  CopyPackageDto,
  CreatePackageDto,
  GetPackagesDto,
  ReplacePackageTransfersDto,
  UpdatePackageDto,
  UpdatePackageStatusDto,
} from "../common/dto/package.dto";

@Controller("packages")
@UseGuards(JwtAuthGuard)
export class PackagesController {
  constructor(
    private readonly packagesService: PackagesService,
  ) {}

  @Post()
  create(@Body() payload: CreatePackageDto) {
    return this.packagesService.create(payload);
  }

  @Get()
  findAll(@Query() query: GetPackagesDto) {
    return this.packagesService.findAll(query);
  }

  @Get(":id")
  findById(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.packagesService.findById(id);
  }

  @Patch(":id")
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() payload: UpdatePackageDto,
  ) {
    return this.packagesService.update(id, payload);
  }

  @Post(":id/apply-itinerary-template")
  applyItineraryTemplate(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() payload: ApplyItineraryTemplateDto,
  ) {
    return this.packagesService.applyItineraryTemplate(
      id,
      payload,
    );
  }

  @Put(":id/itinerary-days")
  assignItineraryDays(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() payload: AssignPackageItineraryDaysDto,
  ) {
    return this.packagesService.assignItineraryDays(
      id,
      payload,
    );
  }

  @Put(":id/transfers")
  replaceTransfers(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() payload: ReplacePackageTransfersDto,
  ) {
    return this.packagesService.replaceTransfers(
      id,
      payload,
    );
  }

  @Post(":id/copy")
  copy(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() payload: CopyPackageDto,
  ) {
    return this.packagesService.copy(id, payload);
  }

  @Patch(":id/status")
  updateStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() payload: UpdatePackageStatusDto,
  ) {
    return this.packagesService.updateStatus(id, payload);
  }

  @Delete(":id")
  delete(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.packagesService.delete(id);
  }
}
