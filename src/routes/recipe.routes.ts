import { Router } from 'express';
import * as controller from '../controllers/recipe.controller';

const router = Router();
router.get('/today', controller.getTodayIdea);
router.get('/:id', controller.getRecipeDetail);

export default router;
