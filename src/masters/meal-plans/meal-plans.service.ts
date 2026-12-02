
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import {
  CreateMealPlanDto,
  GetMealPlansDto,
  UpdateMealPlanDto,
} from "../../common/dto/meal-plan.dto";

import { MealPlansRepository } from "../../common/repositories/meal-plans.repository";

@Injectable()
export class MealPlansService {
  constructor(
    private readonly mealPlansRepository: MealPlansRepository,
  ) {}

  async findAll(query: GetMealPlansDto) {
    return this.mealPlansRepository.findAll(query);
  }

  async findOne(id: string) {
    const mealPlan = await this.mealPlansRepository.findById(id);

    if (!mealPlan) {
      throw new NotFoundException("Meal plan not found.");
    }

    return mealPlan;
  }

  async create(payload: CreateMealPlanDto) {
    const existingMealPlan =
      await this.mealPlansRepository.findByName(payload.name);

    if (existingMealPlan) {
      throw new BadRequestException(
        "Meal plan with this name already exists.",
      );
    }

    return this.mealPlansRepository.create(payload);
  }

  async update(id: string, payload: UpdateMealPlanDto) {
    await this.findOne(id);

    if (Object.keys(payload).length === 0) {
      throw new BadRequestException(
        "At least one field is required to update a meal plan.",
      );
    }

    if (payload.name !== undefined) {
      const existingMealPlan =
        await this.mealPlansRepository.findByName(
          payload.name,
          id,
        );

      if (existingMealPlan) {
        throw new BadRequestException(
          "Meal plan with this name already exists.",
        );
      }
    }

    return this.mealPlansRepository.update(id, payload);
  }

  async updateStatus(id: string, isActive: boolean) {
    await this.findOne(id);

    return this.mealPlansRepository.updateStatus(id, isActive);
  }

  async delete(id: string) {
    await this.findOne(id);

    return this.mealPlansRepository.delete(id);
  }
}
