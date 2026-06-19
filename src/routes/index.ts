import { Router } from 'express';
import { sendResponse } from '../utils/sendResponse';
import { HTTP_STATUS } from '../common/constants';
import authRouter from '../modules/auth/auth.routes';
import operatorRouter from '../modules/operators/operator.routes';

const router = Router();

// Health check endpoint
router.get('/health', (req, res) => {
  sendResponse(res, {
    statusCode: HTTP_STATUS.OK,
    success: true,
    message: 'Parking Backend Running',
  });
});

// Route Mounts
router.use('/auth', authRouter);
router.use('/operators', operatorRouter);

export default router;
