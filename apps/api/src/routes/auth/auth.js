// UPDATE (Week 31 Day 5, owner menu, Settings and page intros): mounts logoutRouter (apps/api/src/routes/auth/logout.js) so POST /v1/logout exists. Nothing was removed.
import { Router } from 'express';
import signupRouter from './signup.js';
import loginRouter from './login.js';
import meRouter from './me.js';
import logoutRouter from './logout.js';   // (Week 31 Day 5) POST /logout clears the login cookie

const router = Router();

// Mount all auth routes
router.use(signupRouter);
router.use(loginRouter);
router.use(meRouter);
router.use(logoutRouter);   // (Week 31 Day 5)

export default router;