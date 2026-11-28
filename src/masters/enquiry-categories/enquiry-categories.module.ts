import { Module } from '@nestjs/common';

import { EnquiryCategoriesController } from './enquiry-categories.controller';
import { EnquiryCategoriesService } from './enquiry-categories.service';
import { EnquiryCategoriesRepository } from '../../common/repositories/enquiry-categories.repository';

@Module({
  controllers: [EnquiryCategoriesController],
  providers: [EnquiryCategoriesService, EnquiryCategoriesRepository],
  exports: [EnquiryCategoriesService],
})
export class EnquiryCategoriesModule {}
