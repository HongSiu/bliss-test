import type { Role } from '../generated/prisma/client.js';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: Role;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
    refreshTokens: false;
  }
}
