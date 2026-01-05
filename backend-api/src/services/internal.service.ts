import axios, { AxiosInstance } from 'axios';

/**
 * Internal Microservices Communication
 * Direct HTTP calls without service mesh or client libraries
 * These are internal company services with custom protocols
 */

/**
 * Internal Auth Service Client
 * Custom authentication microservice
 */
export class AuthServiceClient {
  private baseURL: string;
  private client: AxiosInstance;

  constructor() {
    this.baseURL = process.env.AUTH_SERVICE_URL || 'http://internal-auth.company.local:3001';
    
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'X-Service-Name': 'payment-gateway',
        'X-Service-Secret': process.env.INTERNAL_SERVICE_SECRET || '',
      },
      timeout: 5000,
    });
  }

  /**
   * Verify user token with internal auth service
   */
  async verifyToken(token: string): Promise<any> {
    try {
      const response = await this.client.post('/api/internal/verify-token', {
        token,
      });
      return response.data;
    } catch (error: any) {
      console.error('Auth Service Error:', error.response?.data);
      throw new Error(`Token verification failed: ${error.message}`);
    }
  }

  /**
   * Get user permissions
   */
  async getUserPermissions(userId: string): Promise<string[]> {
    try {
      const response = await this.client.get(`/api/internal/users/${userId}/permissions`);
      return response.data.permissions;
    } catch (error: any) {
      console.error('Auth Service Error:', error.response?.data);
      throw new Error(`Failed to get permissions: ${error.message}`);
    }
  }

  /**
   * Check if user has specific permission
   */
  async hasPermission(userId: string, permission: string): Promise<boolean> {
    try {
      const response = await this.client.post('/api/internal/check-permission', {
        userId,
        permission,
      });
      return response.data.hasPermission;
    } catch (error: any) {
      console.error('Auth Service Error:', error.response?.data);
      return false;
    }
  }

  /**
   * Create service-to-service auth token
   */
  async createServiceToken(targetService: string): Promise<string> {
    try {
      const response = await this.client.post('/api/internal/service-token', {
        targetService,
      });
      return response.data.token;
    } catch (error: any) {
      console.error('Auth Service Error:', error.response?.data);
      throw new Error(`Failed to create service token: ${error.message}`);
    }
  }
}

/**
 * Internal Notification Service Client
 */
export class NotificationServiceClient {
  private baseURL: string;
  private client: AxiosInstance;

  constructor() {
    this.baseURL = process.env.NOTIFICATION_SERVICE_URL || 'http://internal-notify.company.local:3002';
    
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'X-Service-Name': 'payment-gateway',
        'X-Service-Secret': process.env.INTERNAL_SERVICE_SECRET || '',
      },
      timeout: 5000,
    });
  }

  /**
   * Send notification via internal service
   */
  async sendNotification(params: {
    userId: string;
    type: 'email' | 'sms' | 'push' | 'in-app';
    template: string;
    data: any;
    priority?: 'low' | 'medium' | 'high';
  }) {
    try {
      const response = await this.client.post('/api/internal/send', params);
      return response.data;
    } catch (error: any) {
      console.error('Notification Service Error:', error.response?.data);
      throw new Error(`Failed to send notification: ${error.message}`);
    }
  }

  /**
   * Send bulk notifications
   */
  async sendBulkNotifications(notifications: Array<{
    userId: string;
    type: string;
    template: string;
    data: any;
  }>) {
    try {
      const response = await this.client.post('/api/internal/send-bulk', {
        notifications,
      });
      return response.data;
    } catch (error: any) {
      console.error('Notification Service Error:', error.response?.data);
      throw new Error(`Failed to send bulk notifications: ${error.message}`);
    }
  }

  /**
   * Get notification status
   */
  async getNotificationStatus(notificationId: string) {
    try {
      const response = await this.client.get(`/api/internal/status/${notificationId}`);
      return response.data;
    } catch (error: any) {
      console.error('Notification Service Error:', error.response?.data);
      throw new Error(`Failed to get notification status: ${error.message}`);
    }
  }
}

/**
 * ML Fraud Detection Service Client
 * Internal machine learning service for fraud detection
 */
export class FraudDetectionClient {
  private baseURL: string;
  private client: AxiosInstance;

  constructor() {
    this.baseURL = process.env.FRAUD_DETECTION_URL || 'http://ml-fraud.company.local:5000';
    
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'X-Service-Name': 'payment-gateway',
        'X-API-Key': process.env.FRAUD_DETECTION_API_KEY || '',
      },
      timeout: 10000, // ML service might be slower
    });
  }

  /**
   * Analyze transaction for fraud
   */
  async analyzeTransaction(transaction: {
    userId: string;
    amount: number;
    currency: string;
    paymentMethod: string;
    ipAddress: string;
    userAgent: string;
    deviceFingerprint?: string;
    billingAddress?: any;
    shippingAddress?: any;
  }): Promise<{
    riskScore: number;
    riskLevel: 'low' | 'medium' | 'high';
    flags: string[];
    shouldBlock: boolean;
    reasons: string[];
  }> {
    try {
      const response = await this.client.post('/api/v2/analyze', {
        transaction,
        timestamp: Date.now(),
      });
      return response.data;
    } catch (error: any) {
      console.error('Fraud Detection Error:', error.response?.data);
      // Don't block transaction if ML service is down
      return {
        riskScore: 0.5,
        riskLevel: 'medium',
        flags: ['service_unavailable'],
        shouldBlock: false,
        reasons: ['Fraud detection service unavailable'],
      };
    }
  }

  /**
   * Report fraud case for model training
   */
  async reportFraud(transactionId: string, isFraud: boolean, reason?: string) {
    try {
      const response = await this.client.post('/api/v2/report', {
        transactionId,
        isFraud,
        reason,
        reportedAt: Date.now(),
      });
      return response.data;
    } catch (error: any) {
      console.error('Fraud Report Error:', error.response?.data);
      // Don't fail if reporting fails
      return { success: false };
    }
  }

  /**
   * Get user risk profile
   */
  async getUserRiskProfile(userId: string) {
    try {
      const response = await this.client.get(`/api/v2/users/${userId}/risk-profile`);
      return response.data;
    } catch (error: any) {
      console.error('Risk Profile Error:', error.response?.data);
      throw new Error(`Failed to get risk profile: ${error.message}`);
    }
  }

  /**
   * Check velocity limits
   */
  async checkVelocity(userId: string, amount: number, timeWindow: string = '1h') {
    try {
      const response = await this.client.post('/api/v2/velocity-check', {
        userId,
        amount,
        timeWindow,
      });
      return response.data;
    } catch (error: any) {
      console.error('Velocity Check Error:', error.response?.data);
      return { exceedsLimit: false };
    }
  }
}
