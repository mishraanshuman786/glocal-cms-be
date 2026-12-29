import { Module } from "@nestjs/common";

import { DatabaseModule } from "../database/database.module";

import { EnquiriesController } from "./enquiries.controller";
import { EnquiriesService } from "./enquiries.service";
import { EnquiriesRepository } from "../common/repositories/enquiries.repository";

@Module({
  imports: [DatabaseModule],
  controllers: [EnquiriesController],
  providers: [
    EnquiriesService,
    EnquiriesRepository,
  ],
  exports: [
    EnquiriesRepository,
    EnquiriesService,
  ],
})
export class EnquiriesModule {}