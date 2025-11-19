import { SetMetadata } from '@nestjs/common';

export const AUDIT_KEY = 'audit';

/**
 * Audit Decorator
 * Marks a route handler to be automatically audited
 *
 * @param action - The action being performed (e.g., 'user.create', 'tenant.update')
 * @param resource - The resource type (e.g., 'user', 'tenant')
 *
 * @example
 * ```typescript
 * @Audit('user.create', 'user')
 * @Post()
 * async createUser(@Body() data: CreateUserDto) {
 *   return this.userService.create(data);
 * }
 * ```
 */
export const Audit = (action: string, resource: string) =>
  SetMetadata(AUDIT_KEY, { action, resource });
