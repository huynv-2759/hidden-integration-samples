import axios, { AxiosInstance } from 'axios';
import crypto from 'crypto';
import moment from 'moment';

/**
 * VNPay Payment Gateway Integration (Vietnam)
 * Custom implementation - no official SDK available
 * Using direct API calls with specific checksum algorithm
 */
export class VNPayService {
  private tmnCode: string;
  private hashSecret: string;
  private url: string;
  private returnUrl: string;
  private client: AxiosInstance;

  constructor() {
    this.tmnCode = process.env.VNPAY_TMN_CODE || '';
    this.hashSecret = process.env.VNPAY_HASH_SECRET || '';
    this.url = process.env.VNPAY_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
    this.returnUrl = process.env.VNPAY_RETURN_URL || 'http://localhost:3000/payment/vnpay/return';

    this.client = axios.create();
  }

  /**
   * Sort object keys alphabetically (VNPay requirement)
   */
  private sortObject(obj: any): any {
    const sorted: any = {};
    const keys = Object.keys(obj).sort();
    keys.forEach(key => {
      sorted[key] = obj[key];
    });
    return sorted;
  }

  /**
   * Generate VNPay secure hash (proprietary algorithm)
   */
  private generateSecureHash(params: any): string {
    const sortedParams = this.sortObject(params);
    const signData = Object.keys(sortedParams)
      .map(key => `${key}=${sortedParams[key]}`)
      .join('&');

    return crypto
      .createHmac('sha512', this.hashSecret)
      .update(signData)
      .digest('hex');
  }

  /**
   * Create payment URL for VNPay
   */
  createPaymentUrl(params: {
    orderId: string;
    amount: number;
    orderInfo: string;
    ipAddr: string;
    bankCode?: string;
    locale?: string;
  }): string {
    const createDate = moment().format('YYYYMMDDHHmmss');
    const expireDate = moment().add(15, 'minutes').format('YYYYMMDDHHmmss');

    let vnpParams: any = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: this.tmnCode,
      vnp_Locale: params.locale || 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: params.orderId,
      vnp_OrderInfo: params.orderInfo,
      vnp_OrderType: 'other',
      vnp_Amount: params.amount * 100, // VNPay requires amount in smallest currency unit
      vnp_ReturnUrl: this.returnUrl,
      vnp_IpAddr: params.ipAddr,
      vnp_CreateDate: createDate,
      vnp_ExpireDate: expireDate,
    };

    if (params.bankCode) {
      vnpParams.vnp_BankCode = params.bankCode;
    }

    // Generate secure hash
    const secureHash = this.generateSecureHash(vnpParams);
    vnpParams.vnp_SecureHash = secureHash;

    // Build URL
    const queryString = Object.keys(vnpParams)
      .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(vnpParams[key])}`)
      .join('&');

    return `${this.url}?${queryString}`;
  }

  /**
   * Verify return URL from VNPay
   */
  verifyReturnUrl(vnpParams: any): { isValid: boolean; data: any } {
    const secureHash = vnpParams.vnp_SecureHash;
    delete vnpParams.vnp_SecureHash;
    delete vnpParams.vnp_SecureHashType;

    const expectedHash = this.generateSecureHash(vnpParams);
    const isValid = secureHash === expectedHash;

    return {
      isValid,
      data: {
        orderId: vnpParams.vnp_TxnRef,
        amount: parseInt(vnpParams.vnp_Amount) / 100,
        responseCode: vnpParams.vnp_ResponseCode,
        transactionNo: vnpParams.vnp_TransactionNo,
        bankCode: vnpParams.vnp_BankCode,
        payDate: vnpParams.vnp_PayDate,
      },
    };
  }

  /**
   * Query transaction status from VNPay
   * Uses direct API call to VNPay's query endpoint
   */
  async queryTransaction(params: {
    orderId: string;
    transactionDate: string;
    ipAddr: string;
  }) {
    const requestId = moment().format('HHmmss');
    const createDate = moment().format('YYYYMMDDHHmmss');

    const queryParams: any = {
      vnp_RequestId: requestId,
      vnp_Version: '2.1.0',
      vnp_Command: 'querydr',
      vnp_TmnCode: this.tmnCode,
      vnp_TxnRef: params.orderId,
      vnp_OrderInfo: `Query transaction ${params.orderId}`,
      vnp_TransactionDate: params.transactionDate,
      vnp_CreateDate: createDate,
      vnp_IpAddr: params.ipAddr,
    };

    const secureHash = this.generateSecureHash(queryParams);
    queryParams.vnp_SecureHash = secureHash;

    try {
      const response = await this.client.post(
        'https://sandbox.vnpayment.vn/merchant_webapi/api/transaction',
        queryParams,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error: any) {
      console.error('VNPay Query Error:', error.response?.data);
      throw new Error(`VNPay query failed: ${error.message}`);
    }
  }

  /**
   * Create refund request to VNPay
   */
  async createRefund(params: {
    orderId: string;
    amount: number;
    transactionNo: string;
    transactionDate: string;
    createBy: string;
    ipAddr: string;
  }) {
    const requestId = moment().format('HHmmss');
    const createDate = moment().format('YYYYMMDDHHmmss');

    const refundParams: any = {
      vnp_RequestId: requestId,
      vnp_Version: '2.1.0',
      vnp_Command: 'refund',
      vnp_TmnCode: this.tmnCode,
      vnp_TransactionType: '02', // Full refund
      vnp_TxnRef: params.orderId,
      vnp_Amount: params.amount * 100,
      vnp_OrderInfo: `Refund for ${params.orderId}`,
      vnp_TransactionNo: params.transactionNo,
      vnp_TransactionDate: params.transactionDate,
      vnp_CreateBy: params.createBy,
      vnp_CreateDate: createDate,
      vnp_IpAddr: params.ipAddr,
    };

    const secureHash = this.generateSecureHash(refundParams);
    refundParams.vnp_SecureHash = secureHash;

    try {
      const response = await this.client.post(
        'https://sandbox.vnpayment.vn/merchant_webapi/api/transaction',
        refundParams,
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error: any) {
      console.error('VNPay Refund Error:', error.response?.data);
      throw new Error(`VNPay refund failed: ${error.message}`);
    }
  }
}
