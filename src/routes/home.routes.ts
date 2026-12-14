import { Router } from 'express';
import * as controller from '../controllers/home.controller';

const router = Router();
router.get('/', controller.getDashboard);
router.get('/recently-viewed', controller.listRecentlyViewed);
router.post('/recently-viewed', controller.recordRecentlyViewed);
router.delete('/recently-viewed/:recipeId', controller.removeRecentlyViewed);

export default router;
