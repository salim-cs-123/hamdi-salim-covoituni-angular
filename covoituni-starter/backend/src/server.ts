import { app } from './app';
import { seed } from './db';

seed(); // demo data (in-memory). Replaced by the Prisma seed later.

const port = Number(process.env.PORT ?? 5000);
app.listen(port, () => {
  console.log(`API:     http://localhost:${port}/api`);
  console.log(`Swagger: http://localhost:${port}/swagger`);
});
