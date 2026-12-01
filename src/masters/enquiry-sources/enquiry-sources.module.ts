import { Module } from '@nestjs/common';

import { EnquirySourcesController } from './enquiry-sources.controller';
import { EnquirySourcesService } from './enquiry-sources.service';
import { EnquirySourcesRepository } from '../../common/repositories/enquiry-sources.repository';

@Module({
  controllers: [EnquirySourcesController],
  providers: [EnquirySourcesService, EnquirySourcesRepository],
  exports: [EnquirySourcesService],
})
export class EnquirySourcesModule {}
