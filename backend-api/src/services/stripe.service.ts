import axios, { AxiosInstance } from 'axios';
import crypto from 'crypto';

/**
 * Stripe Payment Integration (Direct API calls without official SDK)
 * This is a custom implementation that calls Stripe API directly
 * Hidden knowledge: We're not using @stripe/stripe-js package
 */
export class StripeService {
  private apiKey: string;
  private apiVersion: string;
  private baseURL: string = 'https://api.stripe.com';
  private client: AxiosInstance;

  constructor() {
    this.apiKey = process.env.STRIPE_API_KEY || '';
    this.apiVersion = process.env.STRIPE_API_VERSION || '2023-10-16';
    
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Stripe-Version': this.apiVersion,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
  }

  /**
   * Create a payment intent directly via REST API
   */
  async createPaymentIntent(amount: number, currency: string, metadata?: any) {
    try {
      const params = new URLSearchParams({
        amount: amount.toString(),
        currency: currency,
        'automatic_payment_methods[enabled]': 'true',
      });

      if (metadata) {
        Object.keys(metadata).forEach(key => {
          params.append(`metadata[${key}]`, metadata[key]);
        });
      }

      const response = await this.client.post('/v1/payment_intents', params);
      return response.data;
    } catch (error: any) {
      console.error('Stripe API Error:', error.response?.data);
      throw new Error(`Failed to create payment intent: ${error.message}`);
    }
  }

  /**
   * Verify webhook signature manually
   */
  verifyWebhookSignature(payload: string, signature: string): boolean {
    const secret = process.env.STRIPE_WEBHOOK_SECRET || '';
    const signedPayload = `${payload}`;
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(signedPayload, 'utf8')
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }

  /**
   * Create a customer directly
   */
  async createCustomer(email: string, name: string) {
    const params = new URLSearchParams({
      email,
      name,
    });

    const response = await this.client.post('/v1/customers', params);
    return response.data;
  }

  /**
   * Retrieve payment method
   */
  async getPaymentMethod(paymentMethodId: string) {
    const response = await this.client.get(`/v1/payment_methods/${paymentMethodId}`);
    return response.data;
  }

  /**
   * Create a refund directly
   */
  async createRefund(paymentIntentId: string, amount?: number) {
    const params = new URLSearchParams({
      payment_intent: paymentIntentId,
    });

    if (amount) {
      params.append('amount', amount.toString());
    }

    const response = await this.client.post('/v1/refunds', params);
    return response.data;
  }
}
