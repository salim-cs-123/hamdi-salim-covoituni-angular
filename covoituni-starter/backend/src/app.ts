import cors from 'cors';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { errorHandler } from './errors';
import authRoutes from './routes/auth';
import bookingRoutes from './routes/bookings';
import tripRoutes from './routes/trips';
import { swaggerSpec } from './swagger';

export const app = express();

app.use(cors());
app.use(express.json());

app.use('/swagger', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/swagger.json', (_req, res) => res.json(swaggerSpec));

app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/bookings', bookingRoutes);

app.use('/api', (_req, res) => res.status(404).json({ message: 'Route not found' }));
app.use(errorHandler);
