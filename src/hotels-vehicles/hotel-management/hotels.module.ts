import { Module } from "@nestjs/common";

import { HotelsController } from "./hotels.controller";
import { HotelsService } from "./hotels.service";
import { HotelsRepository } from "../../common/repositories/hotels.repository";

@Module({
  controllers: [HotelsController],
  providers: [HotelsService, HotelsRepository],
  exports: [HotelsService],
})
export class HotelsModule {}