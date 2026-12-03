import path from 'path';
import swaggerJsdoc from 'swagger-jsdoc';

const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});

// Works both from src/ (tsx) and dist/ (node). Forward slashes are required by the glob on Windows.
const routesGlob = path.join(__dirname, 'routes', '*.{ts,js}').replace(/\\/g, '/');

export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'CovoitUni API',
      version: '1.0.0',
      description: 'Student carpooling API: trips, seat bookings and authentication (JWT).',
    },
    servers: [{ url: '/' }],
    tags: [
      { name: 'Auth', description: 'Registration and login' },
      { name: 'Trips', description: 'Publish and search trips' },
      { name: 'Bookings', description: 'Seat requests and their lifecycle' },
    ],
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
      schemas: {
        Error: {
          type: 'object',
          properties: { message: { type: 'string' }, details: { type: 'object', additionalProperties: true } },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer' }, firstName: { type: 'string' }, lastName: { type: 'string' },
            email: { type: 'string', format: 'email' }, phone: { type: 'string', example: '20123456' },
            university: { type: 'string' }, role: { type: 'string', enum: ['USER', 'ADMIN'] },
            isActive: { type: 'boolean' }, createdAt: { type: 'string', format: 'date-time' },
          },
        },
        AuthResponse: {
          type: 'object',
          properties: { token: { type: 'string' }, user: { $ref: '#/components/schemas/User' } },
        },
        RegisterInput: {
          type: 'object',
          required: ['firstName', 'lastName', 'email', 'password', 'phone'],
          properties: {
            firstName: { type: 'string' }, lastName: { type: 'string' },
            email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 8 },
            phone: { type: 'string', pattern: '^\\d{8}$', example: '20123456' }, university: { type: 'string' },
          },
        },
        LoginInput: {
          type: 'object',
          required: ['email', 'password'],
          properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } },
        },
        TripInput: {
          type: 'object',
          required: ['origin', 'destination', 'departureAt', 'seatsTotal', 'pricePerSeat'],
          properties: {
            origin: { type: 'string', example: 'La Marsa' }, destination: { type: 'string', example: 'Campus' },
            departureAt: { type: 'string', format: 'date-time', description: 'At least 1 hour in the future' },
            seatsTotal: { type: 'integer', minimum: 1, maximum: 8 },
            pricePerSeat: { type: 'number', description: 'In TND', example: 3.5 },
            carModel: { type: 'string' }, carColor: { type: 'string' }, plate: { type: 'string' },
            description: { type: 'string' },
          },
        },
        Trip: {
          allOf: [
            { $ref: '#/components/schemas/TripInput' },
            {
              type: 'object',
              properties: {
                id: { type: 'integer' }, driverId: { type: 'integer' },
                seatsAvailable: { type: 'integer', description: 'seatsTotal minus confirmed seats' },
                status: { type: 'string', enum: ['OPEN', 'CANCELLED'] },
                createdAt: { type: 'string', format: 'date-time' },
              },
            },
          ],
        },
        BookingInput: {
          type: 'object',
          required: ['tripId', 'seats'],
          properties: { tripId: { type: 'integer' }, seats: { type: 'integer', minimum: 1, maximum: 8 } },
        },
        BookingStatusInput: {
          type: 'object',
          required: ['status'],
          properties: { status: { type: 'string', enum: ['CONFIRMED', 'REJECTED', 'CANCELLED'] } },
        },
        Booking: {
          type: 'object',
          properties: {
            id: { type: 'integer' }, tripId: { type: 'integer' }, passengerId: { type: 'integer' },
            seats: { type: 'integer' },
            status: { type: 'string', enum: ['PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED'] },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
      },
      responses: {
        BadRequest: errorResponse('Validation error (invalid body, query or id)'),
        Unauthorized: errorResponse('Missing or invalid JWT'),
        Forbidden: errorResponse('Authenticated but not allowed'),
        NotFound: errorResponse('Resource not found'),
        Conflict: errorResponse('Business rule violated (no seats left, duplicate, wrong status...)'),
      },
    },
  },
  apis: [routesGlob],
});
