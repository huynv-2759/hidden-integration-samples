import { Router } from 'express';
import { StripeService } from '../services/stripe.service';
import { MomoService } from '../services/momo.service';
import { VNPayService } from '../services/vnpay.service';
import { ZaloPayService } from '../services/zalopay.service';
import { FraudDetectionClient } from '../services/internal.service';
import { StructuredLogger, PerformanceMonitor } from '../utils/logger.utils';

const router = Router();
const logger = new StructuredLogger('payment-routes');
const perfMonitor = new PerformanceMonitor();
const fraudDetection = new FraudDetectionClient();

/**
 * Create payment with Stripe
 */
router.post('/stripe/create', async (req, res) => {
  const endTimer = perfMonitor.startTimer('stripe_create_payment');
  
  try {
    const { amount, currency, metadata } = req.body;
    
    // Fraud check
    const fraudAnalysis = await fraudDetection.analyzeTransaction({
      userId: req.body.userId,
      amount,
      currency,
      paymentMethod: 'stripe',
      ipAddress: req.ip || '0.0.0.0',
      userAgent: req.headers['user-agent'] || '',
    });

    if (fraudAnalysis.shouldBlock) {
      await logger.warn('Payment blocked by fraud detection', {
        userId: req.body.userId,
        reasons: fraudAnalysis.reasons,
      });
      return res.status(403).json({ error: 'Payment blocked', reasons: fraudAnalysis.reasons });
    }

    const stripeService = new StripeService();
    const paymentIntent = await stripeService.createPaymentIntent(amount, currency, metadata);
    
    await logger.logTransaction({
      type: 'initiated',
      transactionId: paymentIntent.id,
      userId: req.body.userId,
      amount,
      currency,
      paymentMethod: 'stripe',
    });

    endTimer();
    res.json({ success: true, paymentIntent });
  } catch (error: any) {
    endTimer();
    await logger.error('Stripe payment creation failed', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Create payment with Momo
 */
router.post('/momo/create', async (req, res) => {
  try {
    const { orderId, amount, orderInfo } = req.body;
    
    const momoService = new MomoService();
    const result = await momoService.createPayment({
      orderId,
      amount,
      orderInfo,
      redirectUrl: `${process.env.APP_URL}/payment/momo/return`,
      ipnUrl: `${process.env.APP_URL}/api/webhooks/momo`,
    });

    await logger.logTransaction({
      type: 'initiated',
      transactionId: orderId,
      userId: req.body.userId,
      amount,
      currency: 'VND',
      paymentMethod: 'momo',
    });

    res.json({ success: true, payUrl: result.payUrl });
  } catch (error: any) {
    await logger.error('Momo payment creation failed', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Create payment with VNPay
 */
router.post('/vnpay/create', async (req, res) => {
  try {
    const { orderId, amount, orderInfo, bankCode } = req.body;
    
    const vnpayService = new VNPayService();
    const paymentUrl = vnpayService.createPaymentUrl({
      orderId,
      amount,
      orderInfo,
      ipAddr: req.ip || '0.0.0.0',
      bankCode,
    });

    await logger.logTransaction({
      type: 'initiated',
      transactionId: orderId,
      userId: req.body.userId,
      amount,
      currency: 'VND',
      paymentMethod: 'vnpay',
    });

    res.json({ success: true, paymentUrl });
  } catch (error: any) {
    await logger.error('VNPay payment creation failed', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Create payment with ZaloPay
 */
router.post('/zalopay/create', async (req, res) => {
  try {
    const { transId, amount, description, item } = req.body;
    
    const zaloPayService = new ZaloPayService();
    const result = await zaloPayService.createOrder({
      transId,
      amount,
      description,
      item,
    });

    await logger.logTransaction({
      type: 'initiated',
      transactionId: transId,
      userId: req.body.userId,
      amount,
      currency: 'VND',
      paymentMethod: 'zalopay',
    });

    res.json({ success: true, orderUrl: result.order_url });
  } catch (error: any) {
    await logger.error('ZaloPay payment creation failed', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
