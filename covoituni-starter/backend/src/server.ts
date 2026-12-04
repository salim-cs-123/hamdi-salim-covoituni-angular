import { app } from './app';
import { prisma } from './db';

const port = Number(process.env.PORT ?? 5000);

prisma
  .$connect()
  .then(() => {
    app.listen(port, () => {
      console.log(`API:     http://localhost:${port}/api`);
      console.log(`Swagger: http://localhost:${port}/swagger`);
    });
  })
  .catch((error: unknown) => {
    console.error('Unable to connect to the database:', error);
    process.exitCode = 1;
  });
