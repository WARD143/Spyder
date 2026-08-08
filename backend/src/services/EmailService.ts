import { logger } from '../config/logger';

export interface IEmailService {
  sendVerificationEmail(userId: string, email: string, token: string): Promise<void>;
  sendPaymentReceiptEmail(userId: string, email: string, receiptDetails: {
    receiptNumber: string;
    amount: string;
    currency: string;
    txHash: string;
    serviceName: string;
  }): Promise<void>;
  sendServiceApprovalEmail(providerId: string, email: string, serviceName: string): Promise<void>;
  sendPasswordResetEmail(userId: string, email: string, token: string): Promise<void>;
}

export class MockEmailService implements IEmailService {
  async sendVerificationEmail(userId: string, email: string, token: string): Promise<void> {
    logger.info(`[EmailService]: Sending verification email to ${email} (User: ${userId}). Token: ${token}`);
  }

  async sendPaymentReceiptEmail(
    userId: string,
    email: string,
    receiptDetails: {
      receiptNumber: string;
      amount: string;
      currency: string;
      txHash: string;
      serviceName: string;
    }
  ): Promise<void> {
    logger.info(
      `[EmailService]: Sending payment receipt email to ${email} (User: ${userId}). ` +
      `Receipt: ${receiptDetails.receiptNumber}, Amount: ${receiptDetails.amount} ${receiptDetails.currency}, ` +
      `Tx: ${receiptDetails.txHash}, Service: ${receiptDetails.serviceName}`
    );
  }

  async sendServiceApprovalEmail(providerId: string, email: string, serviceName: string): Promise<void> {
    logger.info(`[EmailService]: Sending service approval notification to provider ${email} (ID: ${providerId}) for service "${serviceName}"`);
  }

  async sendPasswordResetEmail(userId: string, email: string, token: string): Promise<void> {
    logger.info(`[EmailService]: Sending password reset link to ${email} (User: ${userId}). Token: ${token}`);
  }
}

export const emailService: IEmailService = new MockEmailService();
