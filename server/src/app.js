import express from 'express';
import { corsMiddleware } from './middleware/cors.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import adminAccountsRoutes from './routes/adminAccounts.routes.js';
import authRoutes from './routes/auth.routes.js';
import availabilityRoutes from './routes/availability.routes.js';
import bookingsRoutes from './routes/bookings.routes.js';
import catalogRoutes from './routes/catalog.routes.js';
import conversationsRoutes from './routes/conversations.routes.js';
import deliveryRoutes from './routes/delivery.routes.js';
import galleryRoutes from './routes/gallery.routes.js';
import jobsRoutes from './routes/jobs.routes.js';
import paymentsRoutes from './routes/payments.routes.js';
import proposalsRoutes from './routes/proposals.routes.js';
import remindersRoutes from './routes/reminders.routes.js';
import settingsRoutes from './routes/settings.routes.js';

/**
 * Create and configure the Express application with all 13 API routers under /api.
 */
export function createApp() {
  const app = express();
  app.disable('x-powered-by');

  app.use(corsMiddleware);
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', catalogRoutes);
  app.use('/api', authRoutes);
  app.use('/api', conversationsRoutes);
  app.use('/api', availabilityRoutes);
  app.use('/api', proposalsRoutes);
  app.use('/api', bookingsRoutes);
  app.use('/api', adminAccountsRoutes);
  app.use('/api', settingsRoutes);
  app.use('/api', paymentsRoutes);
  app.use('/api', remindersRoutes);
  app.use('/api', jobsRoutes);
  app.use('/api', galleryRoutes);
  app.use('/api', deliveryRoutes);

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
