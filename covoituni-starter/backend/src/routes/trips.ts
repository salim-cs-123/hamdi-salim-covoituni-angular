import { Router } from 'express';
import { HttpError, asyncHandler, parseId } from '../errors';
import { authenticate } from '../middleware/auth';
import { bookingsOfTrip } from '../services/bookingService';
import {
  cancelTrip, createTrip, deleteTrip, getTripOrThrow, myTrips, assertOwner,
  searchTrips, tripInputSchema, tripQuerySchema, updateTrip, withAvailability,
} from '../services/tripService';

const router = Router();

/**
 * @openapi
 * /api/trips:
 *   get:
 *     tags: [Trips]
 *     summary: Search upcoming trips
 *     description: Public. Returns open trips departing in the future, sorted by departure time. All filters are optional.
 *     parameters:
 *       - { in: query, name: origin, schema: { type: string }, description: Partial match on the origin }
 *       - { in: query, name: destination, schema: { type: string }, description: Partial match on the destination }
 *       - { in: query, name: date, schema: { type: string, format: date }, description: 'Departure day (YYYY-MM-DD)' }
 *       - { in: query, name: maxPrice, schema: { type: number }, description: Maximum price per seat (TND) }
 *       - { in: query, name: minSeats, schema: { type: integer, minimum: 1 }, description: Minimum seats still available }
 *       - { in: query, name: page, schema: { type: integer, default: 1 } }
 *       - { in: query, name: pageSize, schema: { type: integer, default: 10, maximum: 50 } }
 *     responses:
 *       200:
 *         description: A page of trips
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items: { type: array, items: { $ref: '#/components/schemas/Trip' } }
 *                 total: { type: integer }
 *                 page: { type: integer }
 *                 pageSize: { type: integer }
 *       400: { $ref: '#/components/responses/BadRequest' }
 */
router.get('/', (req, res) => {
  res.json(searchTrips(tripQuerySchema.parse(req.query)));
});

/**
 * @openapi
 * /api/trips/mine:
 *   get:
 *     tags: [Trips]
 *     summary: Trips I drive
 *     description: All trips published by the authenticated user, including cancelled and past ones.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: My trips
 *         content:
 *           application/json:
 *             schema: { type: array, items: { $ref: '#/components/schemas/Trip' } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get('/mine', authenticate, (req, res) => {
  res.json(myTrips(req.auth!.id));
});

/**
 * @openapi
 * /api/trips/{id}:
 *   get:
 *     tags: [Trips]
 *     summary: Trip details
 *     description: Public. Returns one trip with the number of seats still available.
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: The trip
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Trip' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get('/:id', (req, res) => {
  res.json(withAvailability(getTripOrThrow(parseId(req.params.id))));
});

/**
 * @openapi
 * /api/trips:
 *   post:
 *     tags: [Trips]
 *     summary: Publish a trip
 *     description: The authenticated user becomes the driver. Departure must be at least 1 hour away and origin must differ from destination.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/TripInput' }
 *     responses:
 *       201:
 *         description: Trip created
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Trip' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.post('/', authenticate, (req, res) => {
  const trip = createTrip(req.auth!.id, tripInputSchema.parse(req.body));
  res.status(201).json(withAvailability(trip));
});

/**
 * @openapi
 * /api/trips/{id}:
 *   put:
 *     tags: [Trips]
 *     summary: Update a trip
 *     description: Driver (or admin) only. Seats cannot be set below the number of confirmed seats. A cancelled trip cannot be edited.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/TripInput' }
 *     responses:
 *       200:
 *         description: Trip updated
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Trip' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/Conflict' }
 */
router.put('/:id', authenticate, (req, res) => {
  const trip = updateTrip(parseId(req.params.id), req.auth!, tripInputSchema.parse(req.body));
  res.json(withAvailability(trip));
});

/**
 * @openapi
 * /api/trips/{id}/cancel:
 *   post:
 *     tags: [Trips]
 *     summary: Cancel a trip
 *     description: Driver (or admin) only. Marks the trip CANCELLED and cancels every pending or confirmed booking on it.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: Trip cancelled
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Trip' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.post('/:id/cancel', authenticate, (req, res) => {
  res.json(withAvailability(cancelTrip(parseId(req.params.id), req.auth!)));
});

/**
 * @openapi
 * /api/trips/{id}:
 *   delete:
 *     tags: [Trips]
 *     summary: Delete a trip
 *     description: Driver (or admin) only. Refused with 409 if the trip has confirmed bookings (cancel it instead).
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       204: { description: Trip deleted }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/Conflict' }
 */
router.delete('/:id', authenticate, (req, res) => {
  deleteTrip(parseId(req.params.id), req.auth!);
  res.status(204).send();
});

/**
 * @openapi
 * /api/trips/{id}/bookings:
 *   get:
 *     tags: [Bookings]
 *     summary: Booking requests of a trip
 *     description: Driver (or admin) only. Lists every booking request received for the trip.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: Bookings of the trip
 *         content:
 *           application/json:
 *             schema: { type: array, items: { $ref: '#/components/schemas/Booking' } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
router.get(
  '/:id/bookings',
  authenticate,
  asyncHandler((req, res) => {
    const trip = getTripOrThrow(parseId(req.params.id));
    assertOwner(trip, req.auth!);
    res.json(bookingsOfTrip(trip.id));
  }),
);

export default router;
