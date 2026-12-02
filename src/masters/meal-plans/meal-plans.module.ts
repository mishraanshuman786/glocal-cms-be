
import { Module } from "@nestjs/common";

import { MealPlansController } from "./meal-plans.controller";
import { MealPlansService } from "./meal-plans.service";
import { MealPlansRepository } from "../../common/repositories/meal-plans.repository";

@Module({
  controllers: [MealPlansController],
  providers: [MealPlansService, MealPlansRepository],
  exports: [MealPlansService],
})
export class MealPlansModule {}
