import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsEmail, IsOptional, IsString, Length, Matches, MaxLength, MinLength } from 'class-validator'

/**
 * The rules the website already applies client-side
 * (apps/web/src/features/auth/useAuth.ts): a valid email and a password of at
 * least 6 characters. The API is the boundary, so it enforces the same ones.
 */
export class RegisterDto {
  @ApiProperty({ example: 'Noura Al-Harbi' })
  @IsString()
  @Length(2, 120)
  name!: string

  @ApiProperty({ example: 'noura@example.com' })
  @IsEmail()
  @MaxLength(254)
  email!: string

  @ApiProperty({ example: 'correct horse battery', minLength: 6 })
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  password!: string

  @ApiPropertyOptional({ example: '+966500000000' })
  @IsOptional()
  @IsString()
  @Matches(/^[+0-9 ()-]{6,20}$/, { message: 'phone must be a phone number' })
  phone?: string
}

export class LoginDto {
  @ApiProperty({ example: 'noura@example.com' })
  @IsEmail()
  @MaxLength(254)
  email!: string

  @ApiProperty({ example: 'correct horse battery' })
  @IsString()
  @MaxLength(128)
  password!: string
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  @MaxLength(128)
  currentPassword!: string

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string
}

export class ChangeEmailDto {
  @ApiProperty()
  @IsString()
  @MaxLength(128)
  currentPassword!: string

  @ApiProperty({ example: 'new.address@example.com' })
  @IsEmail()
  @MaxLength(254)
  newEmail!: string
}
