import { Policy } from '@nestjs/authorization';
import { Role } from '../generated/prisma/client.js';
import type { AuthUser } from '../auth/auth-user.js';

@Policy()
export class UserPolicy {
  viewFullHkid(user: AuthUser | null): boolean {
    return user?.role === Role.ADMIN;
  }
}
