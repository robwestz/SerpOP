import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';

/**
 * Permissions Decorator
 * Specify required permissions for endpoint
 *
 * @example
 * @Permissions({ category: 'projects', action: 'create' })
 * @Permissions({ category: 'team', action: 'manage' })
 */
export const Permissions = (...permissions: Array<{ category: string; action: string }>) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
