import express from 'express';
import {
  cancelRoomHandler,
  createRoomHandler,
  createRoomSchema,
  getPublicRooms,
  getRoomHandler,
  getSubmissionsHandler,
  joinRoomHandler,
  leaveRoomHandler,
  readySchema,
  runVisibleTestsHandler,
  setReadyHandler,
  startRoomHandler,
  submitCodeSchema,
  submitSolutionHandler,
} from '../controllers/roomController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/', getPublicRooms);
router.post('/', validateBody(createRoomSchema), createRoomHandler);
router.get('/:code', getRoomHandler);
router.post('/:code/join', joinRoomHandler);
router.post('/:code/leave', leaveRoomHandler);
router.post('/:code/ready', validateBody(readySchema), setReadyHandler);
router.post('/:code/start', startRoomHandler);
router.post('/:code/cancel', cancelRoomHandler);
router.post('/:code/run', validateBody(submitCodeSchema), runVisibleTestsHandler);
router.post('/:code/submit', validateBody(submitCodeSchema), submitSolutionHandler);
router.get('/:code/submissions', getSubmissionsHandler);

export default router;
