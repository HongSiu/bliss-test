import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import type { AuthUser } from '../auth/auth-user.js';
import type { PaginationQuery } from './users.schemas.js';
import { maskHkid } from './hkid.js';
import { UserPolicy } from './user.policy.js';
import { UsersRepository, type UserRecord } from './users.repository.js';

export interface PublicUser {
  id: number;
  name: string;
  age: number;
  hkid: string;
}

export interface PaginatedUsers {
  total: number;
  page: number;
  limit: number;
  data: PublicUser[];
}

@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    private readonly authorization: AuthorizationService,
  ) {}

  async list(query: PaginationQuery, viewer: AuthUser): Promise<PaginatedUsers> {
    const { total, records } = await this.users.paginate(query.page, query.limit);
    const present = await this.presenter(viewer);
    return {
      total,
      page: query.page,
      limit: query.limit,
      data: records.map(present),
    };
  }

  async findOne(id: number, viewer: AuthUser): Promise<PublicUser> {
    const record = await this.users.findPublicById(id);
    if (!record) throw new NotFoundException(`User ${id} was not found`);
    const present = await this.presenter(viewer);
    return present(record);
  }

  private async presenter(viewer: AuthUser) {
    const reveal = await this.authorization.can(UserPolicy, 'viewFullHkid', viewer);
    return (record: UserRecord): PublicUser => ({
      id: record.id,
      name: record.name,
      age: record.age,
      hkid: reveal ? record.hkid : maskHkid(record.hkid),
    });
  }
}
