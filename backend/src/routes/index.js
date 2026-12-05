import { Router } from 'express';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { publicRoutes } from '../modules/public/public.routes.js';
import { patientRoutes } from '../modules/patient/patient.routes.js';
import { doctorRoutes } from '../modules/provider/doctor.routes.js';
import { manageRoutes } from '../modules/provider/manage.routes.js';
import { adminRoutes } from '../modules/admin/admin.routes.js';

export const api = Router();

api.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'hakeem-api', time: new Date().toISOString() });
});

// order matters: public routes first (e.g. GET /reviews), then the signed-in areas
api.use(authRoutes);
api.use(publicRoutes);
api.use(patientRoutes);
api.use(doctorRoutes);
api.use(manageRoutes);
api.use(adminRoutes);
