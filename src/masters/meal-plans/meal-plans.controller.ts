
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

import {
  CreateMealPlanDto,
  GetMealPlansDto,
  UpdateMealPlanDto,
  UpdateMealPlanStatusDto,
} from "../../common/dto/meal-plan.dto";

import { MealPlansService } from "./meal-plans.service";

@Controller("masters/meal-plans")
@UseGuards(JwtAuthGuard)
export class MealPlansController {
  constructor(
    private readonly mealPlansService: MealPlansService,
  ) {}

  @Post()
  async create(@Body() payload: CreateMealPlanDto) {
    const data = await this.mealPlansService.create(payload);

    return {
      success: true,
      message: "Meal plan created successfully.",
      data,
    };
  }

  @Get()
  async findAll(@Query() query: GetMealPlansDto) {
    const result = await this.mealPlansService.findAll(query);

    return {
      success: true,
      message: "Meal plans fetched successfully.",
      data: result.data,
      pagination: result.pagination,
    };
  }

  @Get(":id")
  async findOne(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    const data = await this.mealPlansService.findOne(id);

    return {
      success: true,
      message: "Meal plan fetched successfully.",
      data,
    };
  }

  @Patch(":id/status")
  async updateStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() payload: UpdateMealPlanStatusDto,
  ) {
    const data = await this.mealPlansService.updateStatus(
      id,
      payload.isActive,
    );

    return {
      success: true,
      message: "Meal plan status updated successfully.",
      data,
    };
  }

  @Patch(":id")
  async update(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() payload: UpdateMealPlanDto,
  ) {
    const data = await this.mealPlansService.update(id, payload);

    return {
      success: true,
      message: "Meal plan updated successfully.",
      data,
    };
  }

  @Delete(":id")
  async delete(
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    const data = await this.mealPlansService.delete(id);

    return {
      success: true,
      message: "Meal plan deleted successfully.",
      data,
    };
  }
}
