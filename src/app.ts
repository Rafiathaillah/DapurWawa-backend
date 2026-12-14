import cors from 'cors';
import express, { Request, Response } from 'express';
import swaggerUi from 'swagger-ui-express';
import { authenticate } from './middleware/auth';
import { errorHandler } from './middleware/error-handler';
import { ErrorResponse } from './models/error.response';
import { openApiDocument } from './openapi';
import authRoutes from './routes/auth.routes';
import categoryRoutes from './routes/category.routes';
import homeRoutes from './routes/home.routes';
import recipeRoutes from './routes/recipe.routes';

const app = express();

app.use(cors({
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'QUERY'],
}));
app.use(express.json());
app.get('/openapi.json', function openApiJson(_req: Request, res: Response) {
  res.json(openApiDocument);
});
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));
app.use('/auth', authRoutes);
app.use('/home', authenticate, homeRoutes);
app.use('/recipes', authenticate, recipeRoutes);
app.use('/categories', authenticate, categoryRoutes);
app.use(function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: 'Route not found' } satisfies ErrorResponse);
});

app.use(errorHandler);

export default app;
