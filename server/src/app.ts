import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes';
import businessRoutes from './routes/businessRoutes';
import syncRoutes from './routes/syncRoutes';
import reportRoutes from './routes/reportRoutes';
import morgan from 'morgan';

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan('tiny'));

app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'InvoiceApp Backend Live' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/business', businessRoutes);
app.use('/api/v1/sync', syncRoutes);
app.use('/api/v1/reports', reportRoutes);

export default app;