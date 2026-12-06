import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { PrismaService } from '../prisma/prisma.service.js';

const authSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
} as const;

const publicSelect = {
  id: true,
  name: true,
  age: true,
  hkid: true,
} as const;

export interface UserRecord {
  id: number;
  name: string;
  age: number;
  hkid: string;
}

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findCredentials(email: string) {
    const row = await this.prisma.user.findUnique({
      where: { email },
      select: { ...authSelect, passwordHash: true },
    });
    if (!row) return null;

    const { passwordHash, ...user } = row;
    return { user, passwordHash };
  }

  findById(id: number): Promise<AuthUser | null> {
    return this.prisma.user.findUnique({ where: { id }, select: authSelect });
  }

  findPublicById(id: number): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { id }, select: publicSelect });
  }

  async paginate(page: number, limit: number) {
    const [total, records] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.user.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { id: 'asc' },
        select: publicSelect,
      }),
    ]);

    return { total, records };
  }

  updatePasswordHash(id: number, passwordHash: string) {
    return this.prisma.user.update({
      where: { id },
      data: { passwordHash },
      select: { id: true },
    });
  }
}
