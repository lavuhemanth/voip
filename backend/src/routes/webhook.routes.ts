import { Router } from 'express';
import { logger } from '../config/logger.js';
import { handleStripeEvent } from '../services/stripe-webhook.service.js';
import { verifyWebhookSignature } from '../services/stripe.service.js';

const router = Router();

router.post('/stripe', async (req, res) => {
  const signature = req.header('stripe-signature');
  if (!signature || !req.rawBody) {
    return res.status(400).send('Missing stripe-signature header');
  }

  try {
    const event = verifyWebhookSignature(req.rawBody, signature);
    await handleStripeEvent(event);
    return res.json({ received: true });
  } catch (error) {
    logger.error('Stripe webhook processing failed', { error });
    return res.status(400).send(`Webhook Error: ${(error as Error).message}`);
  }
});

export default router;


