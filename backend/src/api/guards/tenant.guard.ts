import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Request } from 'express';

/**
 * TenantGuard ensures that users can only access resources belonging to their tenant.
 * This guard should be applied globally or to routes that access tenant-specific resources.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const user = (request as any).user;

    if (!user || !user.tenantId) {
      throw new ForbiddenException('Tenant information not available');
    }

    // Extract tenant ID from request parameters, query, or body
    const requestTenantId = this.extractTenantId(request);

    if (!requestTenantId) {
      // No tenant ID in request means it's a tenant-agnostic route
      return true;
    }

    // Verify user's tenant matches requested tenant
    if (user.tenantId !== requestTenantId) {
      throw new ForbiddenException('Access denied to resources from another tenant');
    }

    return true;
  }

  private extractTenantId(request: Request): string | null {
    // Check various places where tenant ID might be
    const params = request.params as any;
    const query = request.query as any;
    const body = request.body as any;

    return (
      params?.tenantId ||
      query?.tenantId ||
      body?.tenantId ||
      null
    );
  }
}
