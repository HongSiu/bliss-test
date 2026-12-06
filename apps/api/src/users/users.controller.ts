import { Controller, Get, Param, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user.js';
import { paginationQuerySchema, userIdSchema, type PaginationQuery } from './users.schemas.js';
import { UsersService } from './users.service.js';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @Can.Anyone()
  @ApiOkResponse({
    description: 'A page of users. HKID numbers are masked unless the caller is an admin.',
  })
  list(
    @Query({ schema: paginationQuerySchema }) query: PaginationQuery,
    @CurrentUser() viewer: AuthUser,
  ) {
    return this.users.list(query, viewer);
  }

  @Get(':id')
  @Can.Anyone()
  @ApiOkResponse({
    description: 'One user. The id must be a positive integer.',
  })
  findOne(
    @Param('id', { schema: userIdSchema }) id: number,
    @CurrentUser() viewer: AuthUser,
  ) {
    return this.users.findOne(id, viewer);
  }
}
