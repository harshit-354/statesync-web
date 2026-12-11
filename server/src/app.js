import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './config/env.js';
import apiRoutes from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

// Builds the app without listening or connecting to the DB, so tests can
// import it and call it directly with Supertest.
const app = express();

app.use(helmet());
app.use(cors({ origin: config.clientOrigin }));
// The limit stops oversized payloads early. 100kb is plenty for a dashboard draft.
app.use(express.json({ limit: '100kb' }));
if (config.nodeEnv === 'development') app.use(morgan('dev'));

app.use('/api', apiRoutes);

// Order matters: these must come after all routes.
app.use(notFound);
app.use(errorHandler);

export default app;
