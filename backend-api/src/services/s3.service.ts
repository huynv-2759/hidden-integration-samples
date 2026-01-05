import axios, { AxiosInstance } from 'axios';

/**
 * AWS S3 Integration WITHOUT using AWS SDK
 * Direct HTTP calls to S3 REST API with manual signature generation
 * Hidden knowledge: Not using aws-sdk or @aws-sdk/* packages
 */
export class S3Service {
  private accessKeyId: string;
  private secretAccessKey: string;
  private bucket: string;
  private region: string;
  private endpoint: string;
  private client: AxiosInstance;

  constructor() {
    this.accessKeyId = process.env.AWS_ACCESS_KEY_ID || '';
    this.secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY || '';
    this.bucket = process.env.AWS_S3_BUCKET || '';
    this.region = process.env.AWS_REGION || 'ap-southeast-1';
    this.endpoint = `https://${this.bucket}.s3.${this.region}.amazonaws.com`;

    this.client = axios.create({
      baseURL: this.endpoint,
    });
  }

  /**
   * Generate AWS Signature V4
   * This is complex signing algorithm implemented manually
   */
  private generateSignatureV4(method: string, path: string, headers: any, payload: string = ''): string {
    const crypto = require('crypto');
    const moment = require('moment');

    const amzDate = moment.utc().format('YYYYMMDDTHHmmss') + 'Z';
    const dateStamp = moment.utc().format('YYYYMMDD');

    // Canonical request
    const canonicalUri = path;
    const canonicalQueryString = '';
    const canonicalHeaders = Object.keys(headers)
      .sort()
      .map(key => `${key.toLowerCase()}:${headers[key]}\n`)
      .join('');
    const signedHeaders = Object.keys(headers).sort().map(k => k.toLowerCase()).join(';');
    const payloadHash = crypto.createHash('sha256').update(payload).digest('hex');

    const canonicalRequest = `${method}\n${canonicalUri}\n${canonicalQueryString}\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;

    // String to sign
    const algorithm = 'AWS4-HMAC-SHA256';
    const credentialScope = `${dateStamp}/${this.region}/s3/aws4_request`;
    const stringToSign = `${algorithm}\n${amzDate}\n${credentialScope}\n${crypto.createHash('sha256').update(canonicalRequest).digest('hex')}`;

    // Signing key
    const kDate = crypto.createHmac('sha256', `AWS4${this.secretAccessKey}`).update(dateStamp).digest();
    const kRegion = crypto.createHmac('sha256', kDate).update(this.region).digest();
    const kService = crypto.createHmac('sha256', kRegion).update('s3').digest();
    const kSigning = crypto.createHmac('sha256', kService).update('aws4_request').digest();

    // Signature
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

    return `${algorithm} Credential=${this.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
  }

  /**
   * Upload file to S3 using direct REST API
   */
  async uploadFile(key: string, content: Buffer, contentType: string = 'application/octet-stream') {
    const moment = require('moment');
    const crypto = require('crypto');

    const amzDate = moment.utc().format('YYYYMMDDTHHmmss') + 'Z';
    const contentHash = crypto.createHash('sha256').update(content).digest('hex');

    const headers = {
      'Host': `${this.bucket}.s3.${this.region}.amazonaws.com`,
      'x-amz-date': amzDate,
      'x-amz-content-sha256': contentHash,
      'Content-Type': contentType,
    } as Record<string, string>;

    const authorization = this.generateSignatureV4('PUT', `/${key}`, headers, content.toString());
    headers['Authorization'] = authorization;

    try {
      await this.client.put(`/${key}`, content, { headers });
      return {
        success: true,
        url: `${this.endpoint}/${key}`,
        key: key,
      };
    } catch (error: any) {
      console.error('S3 Upload Error:', error.response?.data);
      throw new Error(`S3 upload failed: ${error.message}`);
    }
  }

  /**
   * Get file from S3
   */
  async getFile(key: string): Promise<Buffer> {
    const moment = require('moment');
    const amzDate = moment.utc().format('YYYYMMDDTHHmmss') + 'Z';

    const headers: Record<string, string> = {
      'Host': `${this.bucket}.s3.${this.region}.amazonaws.com`,
      'x-amz-date': amzDate,
      'x-amz-content-sha256': 'UNSIGNED-PAYLOAD',
    };

    const authorization = this.generateSignatureV4('GET', `/${key}`, headers);
    headers['Authorization'] = authorization;

    try {
      const response = await this.client.get(`/${key}`, {
        headers,
        responseType: 'arraybuffer',
      });
      return Buffer.from(response.data);
    } catch (error: any) {
      console.error('S3 Get Error:', error.response?.data);
      throw new Error(`S3 get failed: ${error.message}`);
    }
  }

  /**
   * Delete file from S3
   */
  async deleteFile(key: string) {
    const moment = require('moment');
    const amzDate = moment.utc().format('YYYYMMDDTHHmmss') + 'Z';

    const headers: Record<string, string> = {
      'Host': `${this.bucket}.s3.${this.region}.amazonaws.com`,
      'x-amz-date': amzDate,
      'x-amz-content-sha256': 'UNSIGNED-PAYLOAD',
    };

    const authorization = this.generateSignatureV4('DELETE', `/${key}`, headers);
    headers['Authorization'] = authorization;

    try {
      await this.client.delete(`/${key}`, { headers });
      return { success: true };
    } catch (error: any) {
      console.error('S3 Delete Error:', error.response?.data);
      throw new Error(`S3 delete failed: ${error.message}`);
    }
  }

  /**
   * Generate presigned URL manually
   */
  generatePresignedUrl(key: string, expiresIn: number = 3600): string {
    const crypto = require('crypto');
    const moment = require('moment');

    const amzDate = moment.utc().format('YYYYMMDDTHHmmss') + 'Z';
    const dateStamp = moment.utc().format('YYYYMMDD');
    const credentialScope = `${dateStamp}/${this.region}/s3/aws4_request`;

    const params = new URLSearchParams({
      'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
      'X-Amz-Credential': `${this.accessKeyId}/${credentialScope}`,
      'X-Amz-Date': amzDate,
      'X-Amz-Expires': expiresIn.toString(),
      'X-Amz-SignedHeaders': 'host',
    });

    const canonicalRequest = `GET\n/${key}\n${params.toString()}\nhost:${this.bucket}.s3.${this.region}.amazonaws.com\n\nhost\nUNSIGNED-PAYLOAD`;

    const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${credentialScope}\n${crypto.createHash('sha256').update(canonicalRequest).digest('hex')}`;

    const kDate = crypto.createHmac('sha256', `AWS4${this.secretAccessKey}`).update(dateStamp).digest();
    const kRegion = crypto.createHmac('sha256', kDate).update(this.region).digest();
    const kService = crypto.createHmac('sha256', kRegion).update('s3').digest();
    const kSigning = crypto.createHmac('sha256', kService).update('aws4_request').digest();
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

    return `${this.endpoint}/${key}?${params.toString()}&X-Amz-Signature=${signature}`;
  }
}
