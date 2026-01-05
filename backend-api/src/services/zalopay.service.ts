import axios, { AxiosInstance } from 'axios';
import crypto from 'crypto';

/**
 * ZaloPay Integration (Vietnam)
 * No official SDK - custom REST API implementation
 * Uses specific HMAC signing algorithm from ZaloPay docs
 */
export class ZaloPayService {
  private appId: string;
  private key1: string;
  private key2: string;
  private endpoint: string;
  private client: AxiosInstance;

  constructor() {
    this.appId = process.env.ZALOPAY_APP_ID || '';
    this.key1 = process.env.ZALOPAY_KEY1 || '';
    this.key2 = process.env.ZALOPAY_KEY2 || '';
    this.endpoint = process.env.ZALOPAY_ENDPOINT || 'https://sb-openapi.zalopay.vn/v2';

    this.client = axios.create({
      baseURL: this.endpoint,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
  }

  /**
   * Generate MAC signature for ZaloPay request
   * This follows ZaloPay's specific algorithm
   */
  private generateMAC(data: string, key: string): string {
    return crypto
      .createHmac('sha256', key)
      .update(data)
      .digest('hex');
  }

  /**
   * Create order with ZaloPay
   */
  async createOrder(params: {
    transId: string;
    amount: number;
    description: string;
    bankCode?: string;
    embedData?: any;
    item?: any[];
  }) {
    const appTransId = `${moment().format('YYMMDD')}_${params.transId}`;
    const appTime = Date.now();

    const embedData = JSON.stringify(params.embedData || {});
    const item = JSON.stringify(params.item || []);

    // Data for MAC generation (specific order matters!)
    const macData = `${this.appId}|${appTransId}|${params.amount}|${params.description}|${appTime}|${embedData}|${item}`;
    const mac = this.generateMAC(macData, this.key1);

    const orderData: any = {
      app_id: this.appId,
      app_trans_id: appTransId,
      app_user: 'user_' + Date.now(),
      app_time: appTime,
      amount: params.amount,
      description: params.description,
      embed_data: embedData,
      item: item,
      mac: mac,
      callback_url: process.env.ZALOPAY_CALLBACK_URL || 'http://localhost:3000/api/webhooks/zalopay',
    };

    if (params.bankCode) {
      orderData.bank_code = params.bankCode;
    }

    try {
      const response = await this.client.post('/create', new URLSearchParams(orderData));
      return response.data;
    } catch (error: any) {
      console.error('ZaloPay Create Order Error:', error.response?.data);
      throw new Error(`ZaloPay order creation failed: ${error.message}`);
    }
  }

  /**
   * Query order status from ZaloPay
   */
  async queryOrder(appTransId: string) {
    const macData = `${this.appId}|${appTransId}|${this.key1}`;
    const mac = this.generateMAC(macData, this.key1);

    const queryData = {
      app_id: this.appId,
      app_trans_id: appTransId,
      mac: mac,
    };

    try {
      const response = await this.client.post('/query', new URLSearchParams(queryData));
      return response.data;
    } catch (error: any) {
      console.error('ZaloPay Query Error:', error.response?.data);
      throw new Error(`ZaloPay query failed: ${error.message}`);
    }
  }

  /**
   * Verify callback from ZaloPay
   */
  verifyCallback(data: any): boolean {
    const macData = `${data.app_id}|${data.app_trans_id}|${data.pmcid}|${data.bank_code}|${data.amount}|${data.discount_amount}|${data.status}`;
    const expectedMac = this.generateMAC(macData, this.key2);

    return data.mac === expectedMac;
  }

  /**
   * Get bank list from ZaloPay
   */
  async getBankList() {
    const reqtime = Date.now();
    const macData = `${this.appId}|${reqtime}`;
    const mac = this.generateMAC(macData, this.key1);

    try {
      const response = await this.client.post('/getlistmerchantbanks', new URLSearchParams({
        appid: this.appId,
        reqtime: reqtime.toString(),
        mac: mac,
      }));

      return response.data;
    } catch (error: any) {
      console.error('ZaloPay Get Bank List Error:', error.response?.data);
      throw new Error(`Failed to get bank list: ${error.message}`);
    }
  }

  /**
   * Create refund request
   */
  async createRefund(params: {
    zpTransId: string;
    amount: number;
    description: string;
  }) {
    const mRefundId = `${moment().format('YYMMDD')}_${this.appId}_${Date.now()}`;
    const timestamp = Date.now();

    const macData = `${this.appId}|${params.zpTransId}|${params.amount}|${params.description}|${timestamp}`;
    const mac = this.generateMAC(macData, this.key1);

    const refundData = {
      app_id: this.appId,
      zp_trans_id: params.zpTransId,
      amount: String(params.amount),
      description: params.description,
      m_refund_id: mRefundId,
      timestamp: String(timestamp),
      mac: mac,
    };

    try {
      const response = await this.client.post('/refund', new URLSearchParams(refundData as any));
      return response.data;
    } catch (error: any) {
      console.error('ZaloPay Refund Error:', error.response?.data);
      throw new Error(`ZaloPay refund failed: ${error.message}`);
    }
  }
}

// Need moment for date formatting
import moment from 'moment';
