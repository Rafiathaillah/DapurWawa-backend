import { Router } from 'express';
import * as controller from '../controllers/recipe.controller';

const router = Router();
router.get('/', controller.listCategories);

export default router;
