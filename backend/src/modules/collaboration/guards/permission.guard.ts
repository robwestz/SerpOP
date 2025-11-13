import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionService } from '../services/permission.service';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';

/**
 * Permission Guard
 * Checks if user has required permissions to access endpoint
 */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private permissionService: PermissionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<
      Array<{ category: string; action: string }>
    >(PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const teamId = request.params.teamId || request.params.id;

    if (!user || !teamId) {
      throw new ForbiddenException('Missing user or team context');
    }

    // Check all required permissions
    for (const permission of requiredPermissions) {
      const hasPermission = await this.permissionService.checkPermission(
        teamId,
        user.id,
        permission.category,
        permission.action,
      );

      if (!hasPermission) {
        throw new ForbiddenException(
          `Missing required permission: ${permission.category}.${permission.action}`,
        );
      }
    }

    return true;
  }
}
