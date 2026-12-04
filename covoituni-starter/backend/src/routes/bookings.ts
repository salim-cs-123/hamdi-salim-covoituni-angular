import { Router } from 'express';
import { asyncHandler, parseId } from '../errors';
import { authenticate } from '../middleware/auth';
import {
  bookingInputSchema, bookingStatusSchema, changeStatus, deleteBooking,
  myBookings, requestSeats,
} from '../services/bookingService';

const router = Router();
router.use(authenticate); // every booking route requires a logged-in user

/**
 * @openapi
 * /api/bookings:
 *   get:
 *     tags: [Bookings]
 *     summary: My bookings
 *     description: Seat requests made by the authenticated user, newest first, with a short summary of each trip.
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: My bookings
 *         content:
 *           application/json:
 *             schema: { type: array, items: { $ref: '#/components/schemas/Booking' } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await myBookings(req.auth!.id));
  }),
);

/**
 * @openapi
 * /api/bookings:
 *   post:
 *     tags: [Bookings]
 *     summary: Request seats on a trip
 *     description: |
 *       Creates a PENDING booking. Rejected with 409 if the trip is cancelled or departed, if you are the driver,
 *       if you already have an active booking on it, or if you ask for more seats than available.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/BookingInput' }
 *     responses:
 *       201:
 *         description: Booking created (PENDING)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Booking' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/Conflict' }
 */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const booking = await requestSeats(req.auth!.id, bookingInputSchema.parse(req.body));
    res.status(201).json(booking);
  }),
);

/**
 * @openapi
 * /api/bookings/{id}/status:
 *   patch:
 *     tags: [Bookings]
 *     summary: Confirm, reject or cancel a booking
 *     description: |
 *       CONFIRMED / REJECTED: driver only, on a PENDING booking (confirming re-checks the seats left).
 *       CANCELLED: passenger only, on a PENDING or CONFIRMED booking, before departure.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/BookingStatusInput' }
 *     responses:
 *       200:
 *         description: Booking updated
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Booking' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/Conflict' }
 */
router.patch(
  '/:id/status',
  asyncHandler(async (req, res) => {
    const { status } = bookingStatusSchema.parse(req.body);
    res.json(await changeStatus(parseId(req.params.id), req.auth!, status));
  }),
);

/**
 * @openapi
 * /api/bookings/{id}:
 *   delete:
 *     tags: [Bookings]
 *     summary: Delete a closed booking
 *     description: Removes a CANCELLED or REJECTED booking from the history. Active bookings must be cancelled first (409).
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       204: { description: Booking deleted }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409: { $ref: '#/components/responses/Conflict' }
 */
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await deleteBooking(parseId(req.params.id), req.auth!);
    res.status(204).send();
  }),
);

export default router;
