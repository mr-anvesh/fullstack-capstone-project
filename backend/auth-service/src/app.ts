import express from 'express';
import { loginUserController, registerUserController } from './controllers/auth.controller.js';
import { getUserEmail } from './controllers/internalUser.controller.js';

const app = express();
const authRouter = express.Router();

app.use(express.json());
app.get('/internal/users/:id/email', getUserEmail);
authRouter.post('/register', registerUserController);
authRouter.post('/login', loginUserController);

app.use('/auth', authRouter);

export default app;