import { Transform, Type } from "class-transformer";
import {
  IsBoolean,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from "class-validator";

export class CreateHotelDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  hotelName: string;

  @IsString()
  @IsNotEmpty()
  address: string;

  @IsUUID()
  @IsNotEmpty()
  stateId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  city: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  pincode?: string;

  @IsOptional()
  @Transform(({ value }) => {
      if (value === true || value === "true") return true;
      if (value === false || value === "false") return false;
      return value;
    })
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  contactPerson?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  email?: string;

  @IsOptional()
  @IsUrl({
    require_protocol: false,
  })
  @MaxLength(255)
  website?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}



export class UpdateHotelDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  hotelName?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsUUID()
  stateId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  pincode?: string;

  @IsOptional()
  @Transform(({ value }) => {
      if (value === true || value === "true") return true;
      if (value === false || value === "false") return false;
      return value;
    })
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  contactPerson?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  email?: string;

  @IsOptional()
  @IsUrl({
    require_protocol: false,
  })
  @MaxLength(255)
  website?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateHotelStatusDto {
  @Transform(({ value }) => {
      if (value === true || value === "true") return true;
      if (value === false || value === "false") return false;
      return value;
    })
  @IsBoolean()
  isActive: boolean;
}

export class GetHotelsQueryDto {
  

   @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString()
  search?: string;

  @IsOptional()
  @Transform(({ value }) => {
      if (value === true || value === "true") return true;
      if (value === false || value === "false") return false;
      return value;
    })
  @IsBoolean()
  isActive?: boolean;

 @IsOptional()
   @Type(() => Number)
   @IsInt()
   @Min(1)
   page: number = 1;
 
   @IsOptional()
   @Type(() => Number)
   @IsInt()
   @Min(1)
   @Max(100)
   limit: number = 10;
}

