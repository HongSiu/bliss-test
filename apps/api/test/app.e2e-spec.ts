import { execFileSync } from 'node:child_process';
import { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { Role, PrismaClient } from '../src/generated/prisma/client.js';
import { createPrismaAdapter } from '../src/prisma/create-adapter.js';
import { formatHkid, maskHkid } from '../src/users/hkid.js';

describe('User API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaClient;
  let adminToken = '';
  let userToken = '';
  let adminId = 0;
  let userId = 0;
  const adminHkid = formatHkid('A', '123456');
  const userHkid = formatHkid('B', '654321');

  beforeAll(async () => {
    execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
      stdio: 'inherit',
      env: process.env,
    });

    prisma = new PrismaClient({
      adapter: createPrismaAdapter(process.env.DATABASE_URL!),
    });
    await prisma.user.deleteMany();

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();

    const hasher = app.get(PasswordHasher);
    const admin = await prisma.user.create({
      data: {
        email: 'admin@example.com',
        name: 'Ada Cheung',
        age: 41,
        hkid: adminHkid,
        role: Role.ADMIN,
        passwordHash: await hasher.hash('Admin123!'),
      },
    });
    const user = await prisma.user.create({
      data: {
        email: 'user@example.com',
        name: 'Jonah Lee',
        age: 29,
        hkid: userHkid,
        role: Role.USER,
        passwordHash: await hasher.hash('User123!'),
      },
    });
    adminId = admin.id;
    userId = user.id;

    for (let index = 0; index < 11; index += 1) {
      await prisma.user.create({
        data: {
          email: `person${index}@example.com`,
          name: `Person ${index}`,
          age: 20 + index,
          hkid: formatHkid('C', String(300000 + index).padStart(6, '0')),
          role: Role.USER,
          passwordHash: await hasher.hash('directory-only'),
        },
      });
    }
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  it('rejects protected routes without a bearer token', async () => {
    await request(app.getHttpServer()).get('/users').expect(401);
    await request(app.getHttpServer()).get(`/users/${userId}`).expect(401);
  });

  it('answers health checks without credentials', async () => {
    await request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' });
  });

  it('rejects unknown emails and wrong passwords with the same message', async () => {
    const unknown = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'missing@example.com', password: 'User123!' })
      .expect(401);
    const wrong = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'user@example.com', password: 'not-the-password' })
      .expect(401);

    expect(unknown.body.message).toBe('Invalid email or password');
    expect(wrong.body.message).toBe('Invalid email or password');
  });

  it('returns a bearer token for valid credentials', async () => {
    const admin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@example.com', password: 'Admin123!' })
      .expect(200);
    const user = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'User@Example.com', password: 'User123!' })
      .expect(200);

    expect(admin.body.tokenType).toBe('Bearer');
    expect(admin.body.accessToken).toEqual(expect.any(String));
    expect(admin.body.user.role).toBe('ADMIN');
    expect(user.body.user.role).toBe('USER');
    expect(admin.body).not.toHaveProperty('refreshToken');
    adminToken = admin.body.accessToken;
    userToken = user.body.accessToken;
  });

  it('describes the signed-in caller', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    expect(response.body).toMatchObject({
      id: userId,
      name: 'Jonah Lee',
      email: 'user@example.com',
      role: 'USER',
    });
  });

  it('rejects a user id that is not a positive integer', async () => {
    for (const id of ['abc', '1.5', '0', '-3', '01']) {
      await request(app.getHttpServer())
        .get(`/users/${id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(400);
    }
  });

  it('returns 404 for an unknown user', async () => {
    await request(app.getHttpServer())
      .get('/users/999999')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(404);
  });

  it('masks the HKID for a regular user and returns it in full for an admin', async () => {
    const asUser = await request(app.getHttpServer())
      .get(`/users/${adminId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    const asAdmin = await request(app.getHttpServer())
      .get(`/users/${adminId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(asUser.body).toEqual({
      id: adminId,
      name: 'Ada Cheung',
      age: 41,
      hkid: maskHkid(adminHkid),
    });
    expect(asAdmin.body.hkid).toBe(adminHkid);
    expect(asUser.body.hkid).not.toBe(adminHkid);
  });

  it('pages users with total, page, limit, and data', async () => {
    const first = await request(app.getHttpServer())
      .get('/users')
      .query({ page: 1, limit: 10 })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    const second = await request(app.getHttpServer())
      .get('/users')
      .query({ page: '2', limit: '10' })
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(first.body.total).toBe(13);
    expect(first.body.page).toBe(1);
    expect(first.body.limit).toBe(10);
    expect(first.body.data).toHaveLength(10);
    expect(second.body.data).toHaveLength(3);
    expect(first.body.data[0]).toEqual({
      id: adminId,
      name: 'Ada Cheung',
      age: 41,
      hkid: maskHkid(adminHkid),
    });
    expect(second.body.data[0].hkid).toBe(formatHkid('C', '300008'));
    const firstIds = first.body.data.map((row: { id: number }) => row.id);
    const secondIds = second.body.data.map((row: { id: number }) => row.id);
    expect(firstIds.some((id: number) => secondIds.includes(id))).toBe(false);
  });

  it('rejects page and limit values outside the allowed range', async () => {
    await request(app.getHttpServer())
      .get('/users')
      .query({ page: 0, limit: 10 })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(400);
    await request(app.getHttpServer())
      .get('/users')
      .query({ page: 1, limit: 101 })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(400);
  });
});
