import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

/**
 * Tenant Context Middleware
 * Extracts tenant ID from JWT token or header and attaches it to the request
 * Ensures all subsequent operations are scoped to the correct tenant
 */
@Injectable()
export class TenantContextMiddleware implements NestMiddleware {
  private readonly logger = new Logger(TenantContextMiddleware.name);

  use(req: Request, res: Response, next: NextFunction) {
    // Extract tenant ID from JWT payload (set by auth guard)
    const tenantIdFromUser = (req as any).user?.tenantId;

    // For authenticated requests, ALWAYS use JWT tenant (never trust headers)
    // For unauthenticated requests, tenant context may not be available
    const tenantId = tenantIdFromUser;

    if (tenantId) {
      // Attach tenant ID to request for easy access
      (req as any).tenantId = tenantId;
      this.logger.debug(`Tenant context set: ${tenantId}`);
    } else if ((req as any).user) {
      // User is authenticated but has no tenant - this should not happen
      this.logger.warn('Authenticated user without tenant context');
    }

    next();
  }
}
