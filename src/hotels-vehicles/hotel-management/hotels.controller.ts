import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";

import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

import { HotelsService } from "./hotels.service";
import { CreateHotelDto, UpdateHotelDto, UpdateHotelStatusDto, GetHotelsQueryDto } from "../../common/dto/hotel.dto";


@Controller("hotels-vehicles/hotels")
@UseGuards(JwtAuthGuard)
export class HotelsController {
  constructor(
    private readonly hotelsService: HotelsService,
  ) {}

  @Post()
  create(@Body() payload: CreateHotelDto) {
    return this.hotelsService.create(payload);
  }

  @Get()
  findAll(@Query() query: GetHotelsQueryDto) {
    return this.hotelsService.findAll(query);
  }

  @Get(":id")
  findById(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.hotelsService.findById(id);
  }

  @Patch(":id")
  update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() payload: UpdateHotelDto,
  ) {
    return this.hotelsService.update(id, payload);
  }

  @Patch(":id/status")
  updateStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() payload: UpdateHotelStatusDto,
  ) {
    return this.hotelsService.updateStatus(id, payload);
  }

  @Delete(":id")
  delete(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.hotelsService.delete(id);
  }
}