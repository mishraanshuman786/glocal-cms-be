import { Module } from "@nestjs/common";

import { EnquiriesController } from "./enquiries.controller";
import { EnquiriesService } from "./enquiries.service";

import { EnquiriesRepository } from "../common/repositories/enquiries.repository";


@Module({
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