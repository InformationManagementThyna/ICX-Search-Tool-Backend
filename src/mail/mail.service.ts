// src/mail/mail.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: this.config.get<string>('MAIL_USER'),
        pass: this.config.get<string>('MAIL_PASS'), // Gmail App Password
      },
    });
  }

  // ─── send verification code ───────────────────────────────────────────────

  async sendResetCode(to: string, code: string): Promise<void> {
    const expiresIn = '45 seconds';

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <style>
            body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 0; }
            .container { max-width: 520px; margin: 40px auto; background: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
            .header { background: #037EF3; padding: 32px; text-align: center; }
            .header h1 { color: #fff; margin: 0; font-size: 22px; letter-spacing: 1px; }
            .body { padding: 36px 40px; }
            .code-box { background: #f0f6ff; border: 2px dashed #037EF3; border-radius: 8px; text-align: center; padding: 24px; margin: 28px 0; }
            .code { font-size: 42px; font-weight: 900; letter-spacing: 10px; color: #037EF3; }
            .warning { background: #fff8e1; border-left: 4px solid #FFC107; padding: 12px 16px; border-radius: 4px; font-size: 13px; color: #7a6000; margin-top: 20px; }
            .footer { background: #f4f4f4; padding: 20px; text-align: center; font-size: 12px; color: #999; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔐 Password Reset</h1>
            </div>
            <div class="body">
              <p style="color:#333; font-size:15px;">Hello,</p>
              <p style="color:#555; font-size:14px;">We received a request to reset your password. Use the verification code below:</p>
              <div class="code-box">
                <div class="code">${code}</div>
              </div>
              <p style="color:#555; font-size:14px; text-align:center;">
                ⏱ This code expires in <strong>${expiresIn}</strong>.
              </p>
              <div class="warning">
                ⚠️ If you did not request a password reset, please ignore this email. Your account remains secure.
              </div>
            </div>
            <div class="footer">
              AIESEC LC Sfax &nbsp;|&nbsp; This is an automated message, please do not reply.
            </div>
          </div>
        </body>
      </html>
    `;

    await this.transporter.sendMail({
      from: `"AIESEC LC Sfax" <${this.config.get('MAIL_USER')}>`,
      to,
      subject: '🔐 Your Password Reset Code',
      html,
    });

    this.logger.log(`Reset code sent to ${to}`);
  }

  // ─── send password changed confirmation ───────────────────────────────────

  async sendPasswordChangedConfirmation(
    to: string,
    meta: { ip?: string; userAgent?: string; time: string },
  ): Promise<void> {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <style>
            body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 0; }
            .container { max-width: 520px; margin: 40px auto; background: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
            .header { background: #00A878; padding: 32px; text-align: center; }
            .header h1 { color: #fff; margin: 0; font-size: 22px; letter-spacing: 1px; }
            .body { padding: 36px 40px; }
            .info-box { background: #f8f9fa; border-radius: 8px; padding: 20px 24px; margin: 20px 0; }
            .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; font-size: 13px; }
            .info-row:last-child { border-bottom: none; }
            .label { color: #888; }
            .value { color: #333; font-weight: 600; }
            .alert { background: #fff0f0; border-left: 4px solid #e53935; padding: 12px 16px; border-radius: 4px; font-size: 13px; color: #b71c1c; margin-top: 20px; }
            .footer { background: #f4f4f4; padding: 20px; text-align: center; font-size: 12px; color: #999; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>✅ Password Changed Successfully</h1>
            </div>
            <div class="body">
              <p style="color:#333; font-size:15px;">Hello,</p>
              <p style="color:#555; font-size:14px;">Your password has been changed successfully. Here are the details of this action:</p>
              <div class="info-box">
                <div class="info-row">
                  <span class="label">📅 Date & Time</span>
                  <span class="value">${meta.time}</span>
                </div>
                <div class="info-row">
                  <span class="label">🌍 IP Address</span>
                  <span class="value">${meta.ip || 'Unknown'}</span>
                </div>
                <div class="info-row">
                  <span class="label">💻 Device / Browser</span>
                  <span class="value">${meta.userAgent ? meta.userAgent.substring(0, 60) + '...' : 'Unknown'}</span>
                </div>
              </div>
              <div class="alert">
                🚨 If you did <strong>not</strong> make this change, please contact your administrator immediately.
              </div>
            </div>
            <div class="footer">
              AIESEC LC Sfax &nbsp;|&nbsp; This is an automated message, please do not reply.
            </div>
          </div>
        </body>
      </html>
    `;

    await this.transporter.sendMail({
      from: `"AIESEC LC Sfax" <${this.config.get('MAIL_USER')}>`,
      to,
      subject: '✅ Your Password Has Been Changed',
      html,
    });

    this.logger.log(`Password changed confirmation sent to ${to}`);
  }
}
