import axios, { AxiosInstance } from 'axios';
import crypto from 'crypto';

/**
 * Momo E-Wallet Integration (Vietnam)
 * No official NPM package - direct REST API integration
 * This is completely custom implementation based on Momo's documentation
 */
export class MomoService {
  private partnerCode: string;
  private accessKey: string;
  private secretKey: string;
  private endpoint: string;
  private client: AxiosInstance;

  constructor() {
    this.partnerCode = process.env.MOMO_PARTNER_CODE || '';
    this.accessKey = process.env.MOMO_ACCESS_KEY || '';
    this.secretKey = process.env.MOMO_SECRET_KEY || '';
    this.endpoint = process.env.MOMO_ENDPOINT || 'https://payment.momo.vn/v2/gateway/api';

    this.client = axios.create({
      baseURL: this.endpoint,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Generate signature for Momo request
   * This is proprietary algorithm from Momo documentation
   */
  private generateSignature(data: any): string {
    const rawSignature = `accessKey=${this.accessKey}&amount=${data.amount}&extraData=${data.extraData}&ipnUrl=${data.ipnUrl}&orderId=${data.orderId}&orderInfo=${data.orderInfo}&partnerCode=${this.partnerCode}&redirectUrl=${data.redirectUrl}&requestId=${data.requestId}&requestType=${data.requestType}`;
    
    return crypto
      .createHmac('sha256', this.secretKey)
      .update(rawSignature)
      .digest('hex');
  }

  /**
   * Create payment request to Momo
   */
  async createPayment(params: {
    orderId: string;
    amount: number;
    orderInfo: string;
    redirectUrl: string;
    ipnUrl: string;
    extraData?: string;
  }) {
    const requestId = `${Date.now()}_${params.orderId}`;
    const extraData = params.extraData || '';

    const requestData = {
      partnerCode: this.partnerCode,
      accessKey: this.accessKey,
      requestId: requestId,
      amount: params.amount,
      orderId: params.orderId,
      orderInfo: params.orderInfo,
      redirectUrl: params.redirectUrl,
      ipnUrl: params.ipnUrl,
      requestType: 'captureWallet',
      extraData: extraData,
      lang: 'vi',
    };

    const signature = this.generateSignature(requestData);

    try {
      const response = await this.client.post('/create', {
        ...requestData,
        signature,
      });

      return response.data;
    } catch (error: any) {
      console.error('Momo API Error:', error.response?.data);
      throw new Error(`Momo payment creation failed: ${error.message}`);
    }
  }

  /**
   * Query transaction status from Momo
   */
  async queryTransaction(orderId: string, requestId: string) {
    const signature = crypto
      .createHmac('sha256', this.secretKey)
      .update(`accessKey=${this.accessKey}&orderId=${orderId}&partnerCode=${this.partnerCode}&requestId=${requestId}`)
      .digest('hex');

    const response = await this.client.post('/query', {
      partnerCode: this.partnerCode,
      accessKey: this.accessKey,
      requestId: requestId,
      orderId: orderId,
      signature: signature,
      lang: 'vi',
    });

    return response.data;
  }

  /**
   * Verify IPN callback from Momo
   */
  verifyIPNSignature(data: any): boolean {
    const rawSignature = `accessKey=${data.accessKey}&amount=${data.amount}&extraData=${data.extraData}&message=${data.message}&orderId=${data.orderId}&orderInfo=${data.orderInfo}&orderType=${data.orderType}&partnerCode=${data.partnerCode}&payType=${data.payType}&requestId=${data.requestId}&responseTime=${data.responseTime}&resultCode=${data.resultCode}&transId=${data.transId}`;
    
    const expectedSignature = crypto
      .createHmac('sha256', this.secretKey)
      .update(rawSignature)
      .digest('hex');

    return data.signature === expectedSignature;
  }

  /**
   * Create refund request
   */
  async createRefund(orderId: string, transId: string, amount: number) {
    const requestId = `REFUND_${Date.now()}`;
    const description = `Refund for order ${orderId}`;

    const rawSignature = `accessKey=${this.accessKey}&amount=${amount}&description=${description}&orderId=${orderId}&partnerCode=${this.partnerCode}&requestId=${requestId}&transId=${transId}`;
    
    const signature = crypto
      .createHmac('sha256', this.secretKey)
      .update(rawSignature)
      .digest('hex');

    const response = await this.client.post('/refund', {
      partnerCode: this.partnerCode,
      accessKey: this.accessKey,
      requestId: requestId,
      amount: amount,
      transId: transId,
      orderId: orderId,
      description: description,
      signature: signature,
    });

    return response.data;
  }
}
