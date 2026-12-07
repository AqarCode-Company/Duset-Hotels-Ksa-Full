import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator'

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/

/** The same input the website's booking store takes. */
export class CreateBookingDto {
  @ApiProperty({ example: 'deluxe-room' })
  @IsString()
  @Length(1, 80)
  roomId!: string

  @ApiProperty({ example: '2026-12-20' })
  @Matches(ISO_DATE, { message: 'checkIn must be a yyyy-mm-dd date' })
  checkIn!: string

  @ApiProperty({ example: '2026-12-22' })
  @Matches(ISO_DATE, { message: 'checkOut must be a yyyy-mm-dd date' })
  checkOut!: string

  @ApiProperty({ example: 2, minimum: 1, maximum: 10 })
  @IsInt()
  @Min(1)
  @Max(10)
  adults!: number

  @ApiPropertyOptional({ example: 0, minimum: 0, maximum: 10 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10)
  children?: number

  @ApiProperty({ example: 'Noura Al-Harbi' })
  @IsString()
  @Length(2, 120)
  guestName!: string

  @ApiProperty({ example: 'noura@example.com' })
  @IsEmail()
  @MaxLength(254)
  email!: string

  @ApiProperty({ example: '+966500000000' })
  @Matches(/^[+0-9 ()-]{6,20}$/, { message: 'phone must be a phone number' })
  phone!: string

  @ApiProperty({ example: '14:00' })
  @Matches(CLOCK_TIME, { message: 'arrivalTime must be HH:mm' })
  arrivalTime!: string

  @ApiPropertyOptional({ example: 'High floor if possible' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  requests?: string

  @ApiPropertyOptional({ example: 'DUSET10', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  promo?: string | null
}
