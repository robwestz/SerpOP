import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../../database/entities/User.entity';

export const ROLES_KEY = 'roles';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Get required roles from decorator
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Check if user has one of the required roles
    const hasRole = this.checkRole(user.role, requiredRoles);

    if (!hasRole) {
      throw new ForbiddenException(
        `Access denied. Required role(s): ${requiredRoles.join(', ')}`
      );
    }

    return true;
  }

  private checkRole(userRole: UserRole, requiredRoles: UserRole[]): boolean {
    // Define role hierarchy
    const roleHierarchy: Record<UserRole, number> = {
      super_admin: 5,
      admin: 4,
      manager: 3,
      analyst: 2,
      viewer: 1,
    };

    const userRoleLevel = roleHierarchy[userRole] || 0;

    // Check if user has any of the required roles or higher
    return requiredRoles.some(requiredRole => {
      const requiredLevel = roleHierarchy[requiredRole] || 0;
      return userRoleLevel >= requiredLevel;
    });
  }
}
