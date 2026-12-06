import 'dotenv/config';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaClient, Role } from './generated/prisma/client.js';
import { passwordHasherOptions } from './auth/password-options.js';
import { createPrismaAdapter } from './prisma/create-adapter.js';
import { formatHkid } from './users/hkid.js';

interface DirectoryPerson {
  email: string;
  name: string;
  age: number;
  role: (typeof Role)[keyof typeof Role];
  password: string;
}

const directory: DirectoryPerson[] = [
  { email: 'admin@example.com', name: 'Ada Cheung', age: 41, role: Role.ADMIN, password: 'Admin123!' },
  { email: 'user@example.com', name: 'Jonah Lee', age: 29, role: Role.USER, password: 'User123!' },
  { email: 'mei.chan@example.com', name: 'Mei-Ling Chan', age: 36, role: Role.USER, password: 'directory-only' },
  { email: 'priya.shah@example.com', name: 'Priya Shah', age: 33, role: Role.USER, password: 'directory-only' },
  { email: 'omar.haddad@example.com', name: 'Omar Haddad', age: 45, role: Role.USER, password: 'directory-only' },
  { email: 'sofia.martins@example.com', name: 'Sofia Martins', age: 27, role: Role.USER, password: 'directory-only' },
  { email: 'kenji.watanabe@example.com', name: 'Kenji Watanabe', age: 52, role: Role.USER, password: 'directory-only' },
  { email: 'hannah.berg@example.com', name: 'Hannah Berg', age: 31, role: Role.USER, password: 'directory-only' },
  { email: 'lucas.moreau@example.com', name: 'Lucas Moreau', age: 38, role: Role.USER, password: 'directory-only' },
  { email: 'aisha.rahman@example.com', name: 'Aisha Rahman', age: 24, role: Role.USER, password: 'directory-only' },
  { email: 'diego.alvarez@example.com', name: 'Diego Alvarez', age: 47, role: Role.USER, password: 'directory-only' },
  { email: 'freya.nilsen@example.com', name: 'Freya Nilsen', age: 22, role: Role.USER, password: 'directory-only' },
  { email: 'samuel.okonkwo@example.com', name: 'Samuel Okonkwo', age: 58, role: Role.USER, password: 'directory-only' },
  { email: 'ingrid.vogel@example.com', name: 'Ingrid Vogel', age: 44, role: Role.USER, password: 'directory-only' },
  { email: 'theo.papadopoulos@example.com', name: 'Theo Papadopoulos', age: 35, role: Role.USER, password: 'directory-only' },
  { email: 'naomi.cohen@example.com', name: 'Naomi Cohen', age: 26, role: Role.USER, password: 'directory-only' },
  { email: 'elliot.fraser@example.com', name: 'Elliot Fraser', age: 63, role: Role.USER, password: 'directory-only' },
  { email: 'camille.dubois@example.com', name: 'Camille Dubois', age: 30, role: Role.USER, password: 'directory-only' },
  { email: 'harun.demir@example.com', name: 'Harun Demir', age: 39, role: Role.USER, password: 'directory-only' },
  { email: 'isla.macleod@example.com', name: 'Isla MacLeod', age: 28, role: Role.USER, password: 'directory-only' },
  { email: 'rafael.costa@example.com', name: 'Rafael Costa', age: 51, role: Role.USER, password: 'directory-only' },
  { email: 'yuna.park@example.com', name: 'Yuna Park', age: 23, role: Role.USER, password: 'directory-only' },
  { email: 'mateo.silva@example.com', name: 'Mateo Silva', age: 42, role: Role.USER, password: 'directory-only' },
  { email: 'leila.farouk@example.com', name: 'Leila Farouk', age: 34, role: Role.USER, password: 'directory-only' },
];

function identityFor(index: number) {
  if (index === 0) return { prefix: 'A', serial: '123456' };
  if (index === 1) return { prefix: 'B', serial: '654321' };
  const prefix = String.fromCharCode(67 + (index - 2));
  return { prefix, serial: String(200000 + index).padStart(6, '0') };
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is not set');

const prisma = new PrismaClient({ adapter: createPrismaAdapter(databaseUrl) });
const hasher = new PasswordHasher(passwordHasherOptions);

try {
  for (const [index, person] of directory.entries()) {
    const { prefix, serial } = identityFor(index);
    const hkid = formatHkid(prefix, serial);
    const passwordHash = await hasher.hash(person.password);
    await prisma.user.upsert({
      where: { email: person.email },
      create: {
        email: person.email,
        name: person.name,
        age: person.age,
        hkid,
        role: person.role,
        passwordHash,
      },
      update: {
        name: person.name,
        age: person.age,
        hkid,
        role: person.role,
        passwordHash,
      },
    });
  }
  console.log(`Seeded ${directory.length} users`);
} finally {
  await prisma.$disconnect();
}
