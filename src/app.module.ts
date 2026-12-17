
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { MastersModule } from './masters/masters.module';
import { HotelsVehiclesModule } from './hotels-vehicles/hotels-vehicles.module';
import { IntegrationsModule } from './integrations/integrations.module';
import { EnquiriesModule } from './enquiries/enquiries.module';
import { GoogleAdsIntegrationModule } from './integrations/google-ads/google-ads-integration.module';
import { PackagesModule } from './packages/packages.module';
const nodeEnv = process.env.NODE_ENV ?? 'development';

const envFilePath = {
  development: '.env.dev',
  test: '.env.test',
  production: '.env.prod',
} as const;

const selectedEnvFile =
  envFilePath[nodeEnv as keyof typeof envFilePath];

if (!selectedEnvFile) {
  throw new Error(`Unsupported NODE_ENV: ${nodeEnv}`);
}

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: selectedEnvFile,
    }),
    DatabaseModule,
    AuthModule,
    MastersModule,
    PackagesModule,
    HotelsVehiclesModule,
    IntegrationsModule,
    EnquiriesModule,
    GoogleAdsIntegrationModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
