import bcrypt from 'bcryptjs';
import { Role } from './generated/prisma/client';
import { prisma } from './db';

async function seed(): Promise<void> {
  const demoUsers = [
    { firstName: 'Admin', lastName: 'CovoitUni', email: 'admin@covoituni.tn', password: 'Admin123!', role: Role.ADMIN },
    { firstName: 'Samir', lastName: 'Ben Ali', email: 'samir@covoituni.tn', password: 'Passw0rd!', role: Role.USER },
    { firstName: 'Yasmine', lastName: 'Trabelsi', email: 'yasmine@covoituni.tn', password: 'Passw0rd!', role: Role.USER },
  ];
  const users = await Promise.all(
    demoUsers.map(({ password, ...user }) =>
      prisma.user.upsert({
        where: { email: user.email },
        update: {},
        create: {
          ...user,
          phone: '20123456',
          university: 'Université de Tunis',
          passwordHash: bcrypt.hashSync(password, 10),
        },
      }),
    ),
  );

  if ((await prisma.trip.count()) === 0) {
    const [samir, yasmine] = users.slice(1);
    await prisma.trip.createMany({
      data: [
        {
          driverId: samir.id,
          origin: 'La Marsa',
          destination: 'Campus',
          departureAt: new Date(Date.now() + 24 * 3600_000),
          seatsTotal: 4,
          pricePerSeat: 3.5,
          carModel: 'Peugeot 208',
          carColor: 'Blanc',
        },
        {
          driverId: yasmine.id,
          origin: 'Ariana',
          destination: 'Campus',
          departureAt: new Date(Date.now() + 48 * 3600_000),
          seatsTotal: 3,
          pricePerSeat: 2,
          carModel: 'Renault Clio',
          carColor: 'Gris',
        },
      ],
    });
  }
}

seed()
  .catch((error: unknown) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
