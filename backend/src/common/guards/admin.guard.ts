import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../../database/entities/user-tenant.entity';

/**
 * Admin Guard
 * Ensures only admin users can access protected endpoints
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Check if user has admin or owner role
    if (!user.roles || !Array.isArray(user.roles)) {
      throw new ForbiddenException('Invalid user context');
    }

    const hasAdminAccess = user.roles.some(
      (role: string) => role === UserRole.ADMIN || role === UserRole.OWNER
    );

    if (!hasAdminAccess) {
      throw new ForbiddenException('Admin access required');
    }

    return true;
  }
}
