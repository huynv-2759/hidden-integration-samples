import axios, { AxiosInstance } from 'axios';

/**
 * SendGrid Email Service WITHOUT official SDK
 * Direct REST API integration
 * Hidden knowledge: Not using @sendgrid/mail package
 */
export class EmailService {
  private apiKey: string;
  private fromEmail: string;
  private client: AxiosInstance;

  constructor() {
    this.apiKey = process.env.SENDGRID_API_KEY || '';
    this.fromEmail = process.env.SENDGRID_FROM_EMAIL || '';

    this.client = axios.create({
      baseURL: 'https://api.sendgrid.com/v3',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Send email via SendGrid REST API
   */
  async sendEmail(params: {
    to: string | string[];
    subject: string;
    text?: string;
    html?: string;
    templateId?: string;
    dynamicData?: any;
  }) {
    const personalizations: any[] = Array.isArray(params.to)
      ? params.to.map(email => ({ to: [{ email }] }))
      : [{ to: [{ email: params.to }] }];

    if (params.dynamicData) {
      personalizations[0].dynamic_template_data = params.dynamicData;
    }

    const mailData: any = {
      personalizations,
      from: { email: this.fromEmail },
      subject: params.subject,
    };

    if (params.templateId) {
      mailData.template_id = params.templateId;
    } else {
      mailData.content = [];
      if (params.text) {
        mailData.content.push({ type: 'text/plain', value: params.text });
      }
      if (params.html) {
        mailData.content.push({ type: 'text/html', value: params.html });
      }
    }

    try {
      const response = await this.client.post('/mail/send', mailData);
      return { success: true, messageId: response.headers['x-message-id'] };
    } catch (error: any) {
      console.error('SendGrid Error:', error.response?.data);
      throw new Error(`Email sending failed: ${error.message}`);
    }
  }

  /**
   * Send bulk emails
   */
  async sendBulkEmails(emails: Array<{
    to: string;
    subject: string;
    html: string;
    dynamicData?: any;
  }>) {
    const personalizations = emails.map(email => ({
      to: [{ email: email.to }],
      subject: email.subject,
      dynamic_template_data: email.dynamicData || {},
    }));

    const mailData = {
      personalizations,
      from: { email: this.fromEmail },
      content: [{ type: 'text/html', value: emails[0].html }],
    };

    try {
      const response = await this.client.post('/mail/send', mailData);
      return { success: true };
    } catch (error: any) {
      console.error('SendGrid Bulk Error:', error.response?.data);
      throw new Error(`Bulk email sending failed: ${error.message}`);
    }
  }

  /**
   * Get email statistics
   */
  async getStats(startDate: string, endDate?: string) {
    const params: any = { start_date: startDate };
    if (endDate) params.end_date = endDate;

    try {
      const response = await this.client.get('/stats', { params });
      return response.data;
    } catch (error: any) {
      console.error('SendGrid Stats Error:', error.response?.data);
      throw new Error(`Failed to get stats: ${error.message}`);
    }
  }
}

/**
 * Twilio SMS Service WITHOUT official SDK
 * Custom REST API implementation
 */
export class SMSService {
  private accountSid: string;
  private authToken: string;
  private phoneNumber: string;
  private client: AxiosInstance;

  constructor() {
    this.accountSid = process.env.TWILIO_ACCOUNT_SID || '';
    this.authToken = process.env.TWILIO_AUTH_TOKEN || '';
    this.phoneNumber = process.env.TWILIO_PHONE_NUMBER || '';

    this.client = axios.create({
      baseURL: `https://api.twilio.com/2010-04-01/Accounts/${this.accountSid}`,
      auth: {
        username: this.accountSid,
        password: this.authToken,
      },
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
  }

  /**
   * Send SMS via Twilio REST API
   */
  async sendSMS(to: string, message: string) {
    const params = new URLSearchParams({
      To: to,
      From: this.phoneNumber,
      Body: message,
    });

    try {
      const response = await this.client.post('/Messages.json', params);
      return {
        success: true,
        sid: response.data.sid,
        status: response.data.status,
      };
    } catch (error: any) {
      console.error('Twilio SMS Error:', error.response?.data);
      throw new Error(`SMS sending failed: ${error.message}`);
    }
  }

  /**
   * Send SMS with media (MMS)
   */
  async sendMMS(to: string, message: string, mediaUrl: string[]) {
    const params = new URLSearchParams({
      To: to,
      From: this.phoneNumber,
      Body: message,
    });

    mediaUrl.forEach(url => params.append('MediaUrl', url));

    try {
      const response = await this.client.post('/Messages.json', params);
      return {
        success: true,
        sid: response.data.sid,
      };
    } catch (error: any) {
      console.error('Twilio MMS Error:', error.response?.data);
      throw new Error(`MMS sending failed: ${error.message}`);
    }
  }

  /**
   * Get message status
   */
  async getMessageStatus(messageSid: string) {
    try {
      const response = await this.client.get(`/Messages/${messageSid}.json`);
      return response.data;
    } catch (error: any) {
      console.error('Twilio Get Message Error:', error.response?.data);
      throw new Error(`Failed to get message: ${error.message}`);
    }
  }

  /**
   * Send verification code
   */
  async sendVerificationCode(to: string, code: string) {
    const message = `Your verification code is: ${code}. Valid for 10 minutes.`;
    return await this.sendSMS(to, message);
  }
}
