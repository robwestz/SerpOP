import { IsString, IsOptional, IsArray, IsUrl } from 'class-validator';

/**
 * Initiate OAuth Flow DTO
 */
export class InitiateOAuthDto {
  @IsOptional()
  @IsUrl()
  redirectUri?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  scopes?: string[];

  @IsOptional()
  @IsString()
  state?: string;
}

/**
 * OAuth Callback DTO
 */
export class OAuthCallbackDto {
  @IsString()
  code: string;

  @IsString()
  state: string;

  @IsOptional()
  @IsString()
  scope?: string;
}

/**
 * OAuth Authorization Response DTO
 */
export class OAuthAuthorizationResponseDto {
  authUrl: string;
  state: string;
}

/**
 * OAuth Callback Response DTO
 */
export class OAuthCallbackResponseDto {
  success: boolean;
  message: string;
  connectionId?: string;
  properties?: Array<{
    id: string;
    name: string;
    accountId: string;
    accountName: string;
  }>;
}
