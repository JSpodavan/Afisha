import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '../../database/entities/domain.types.js';

export const ROLES_KEY = 'required_roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
