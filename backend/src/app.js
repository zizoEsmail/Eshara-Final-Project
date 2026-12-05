import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env.js';
import { api } from './routes/index.js';
import { errorHandler, notFound } from './middleware/error.js';

export const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || env.corsOrigins.includes(origin)),
    credentials: false,
  }),
);
app.use(express.json({ limit: '1mb' }));
if (env.NODE_ENV === 'development') app.use(morgan('dev')); // quiet in tests and production

app.use('/api/v1', api);

app.use(notFound);
app.use(errorHandler);
