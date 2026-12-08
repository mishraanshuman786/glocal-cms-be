import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from "class-validator";

export enum LeadIntegrationProvider {
  FACEBOOK = "FACEBOOK",
  GOOGLE_ADS = "GOOGLE_ADS",
  WEBSITE = "WEBSITE",
}

export class CreateLeadIntegrationDto {
  @IsEnum(LeadIntegrationProvider)
  provider: LeadIntegrationProvider;

  @IsString()
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  externalAccountId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  externalAccountName?: string;

  @IsUUID()
  enquirySourceId: string;

  @IsOptional()
  @IsObject()
  settings?: Record<string, unknown>;
}

export class UpdateLeadIntegrationDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  externalAccountId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  externalAccountName?: string;

  @IsOptional()
  @IsUUID()
  enquirySourceId?: string;

  @IsOptional()
  @IsObject()
  settings?: Record<string, unknown>;
}