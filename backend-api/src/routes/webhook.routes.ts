import { Router } from 'express';

const router = Router();

// Placeholder routes
router.post('/stripe', (req, res) => {
  res.json({ message: 'Stripe webhook' });
});

router.post('/momo', (req, res) => {
  res.json({ message: 'Momo webhook' });
});

export default router;
