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
        pass: this.config.get<string>('MAIL_PASS'),
      },
    });
  }

  // ─── send verification code ───────────────────────────────────────────────

  async sendResetCode(to: string, code: string): Promise<void> {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Reset your password</title>
</head>
<body style="margin:0;padding:0;background:#F2F4F8;font-family:Arial,Helvetica,sans-serif;">
<div style="max-width:520px;margin:40px auto;padding:0 16px;">
<div style="background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #EAECEF;">

  <!-- top bar -->
  <div style="height:3px;background:#4361EE;"></div>

  <!-- header -->
  <div style="padding:32px 28px 24px;text-align:center;">
    <p style="margin:0 0 20px;font-size:10px;font-weight:600;letter-spacing:3px;color:#BBBBBB;text-transform:uppercase;">
      · AIESEC LC Thyna ·
    </p>
    <div style="width:56px;height:56px;border-radius:50%;background:#EEF1FD;display:inline-flex;align-items:center;justify-content:center;margin-bottom:14px;font-size:24px;line-height:1;">
      🔐
    </div>
    <h1 style="margin:0 0 4px;font-size:20px;font-weight:700;color:#111111;">Reset your password</h1>
    <p style="margin:0;font-size:12px;color:#AAAAAA;">Expires in 45 seconds — do not share</p>
  </div>

  <!-- body -->
  <div style="padding:24px 28px 28px;border-top:1px solid #F2F2F2;">

    <p style="font-size:14px;color:#555555;line-height:1.75;margin:0 0 22px;">
      Hello,<br/><br/>
      We received a password reset request for your account. Use the code below to continue.
    </p>

    <!-- code box -->
    <div style="background:#F7F8FF;border-radius:10px;padding:24px 20px;text-align:center;margin-bottom:18px;">
      <p style="margin:0 0 14px;font-size:10px;letter-spacing:2.5px;color:#BBBBBB;text-transform:uppercase;">
        Your verification code
      </p>
      <p style="margin:0;font-size:48px;font-weight:800;letter-spacing:14px;color:#4361EE;font-family:'Courier New',Courier,monospace;line-height:1;">
        ${code}
      </p>
      <p style="margin:12px 0 0;font-size:12px;color:#BBBBBB;">
        &#9201; Expires in <strong style="color:#666666;">45 seconds</strong>
      </p>
    </div>

    <!-- warning -->
    <div style="background:#FFFBEA;border:1px solid #F5D76E;border-radius:8px;padding:13px 15px;display:flex;align-items:flex-start;gap:9px;">
      <span style="font-size:15px;flex-shrink:0;line-height:1.5;">⚠️</span>
      <p style="margin:0;font-size:13px;color:#7A5800;line-height:1.6;">
        Didn't request this? Ignore this email — your account is safe and no changes were made.
      </p>
    </div>

  </div>

  <!-- footer -->
  <div style="padding:14px 28px;border-top:1px solid #F5F5F5;display:flex;align-items:center;justify-content:space-between;">
    <span style="font-size:11px;color:#CCCCCC;">AIESEC LC Thyna &nbsp;·&nbsp; Automated, do not reply</span>
    <div style="height:2px;width:28px;border-radius:2px;background:#4361EE;"></div>
  </div>

</div>
</div>
</body>
</html>`;

    await this.transporter.sendMail({
      from: `"AIESEC LC Thyna" <${this.config.get('MAIL_USER')}>`,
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
    const ua = meta.userAgent
      ? meta.userAgent.substring(0, 60) + '…'
      : 'Unknown';

    const rows: {
      icon: string;
      iconBg: string;
      label: string;
      value: string;
    }[] = [
      {
        icon: '📅',
        iconBg: '#EEF1FD',
        label: 'Date &amp; time',
        value: meta.time,
      },
      {
        icon: '🌍',
        iconBg: '#E8F7F2',
        label: 'IP address',
        value: meta.ip || 'Unknown',
      },
      { icon: '💻', iconBg: '#FFF4E8', label: 'Device / browser', value: ua },
    ];

    const rowsHtml = rows
      .map(
        (r, i) => `
      <div style="display:flex;align-items:center;gap:12px;padding:12px 16px;${i < rows.length - 1 ? 'border-bottom:1px solid #F0F0F0;' : ''}">
        <div style="width:30px;height:30px;border-radius:7px;background:${r.iconBg};display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;font-size:14px;line-height:1;">${r.icon}</div>
        <div style="min-width:0;">
          <p style="margin:0 0 1px;font-size:11px;color:#BBBBBB;">${r.label}</p>
          <p style="margin:0;font-size:13px;font-weight:600;color:#222222;word-break:break-all;">${r.value}</p>
        </div>
      </div>`,
      )
      .join('');

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Password changed</title>
</head>
<body style="margin:0;padding:0;background:#F2F4F8;font-family:Arial,Helvetica,sans-serif;">
<div style="max-width:520px;margin:40px auto;padding:0 16px;">
<div style="background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #EAECEF;">

  <!-- top bar -->
  <div style="height:3px;background:#0B9E6B;"></div>

  <!-- header -->
  <div style="padding:32px 28px 24px;text-align:center;">
    <p style="margin:0 0 20px;font-size:10px;font-weight:600;letter-spacing:3px;color:#BBBBBB;text-transform:uppercase;">
      · AIESEC LC Thyna ·
    </p>
    <div style="width:56px;height:56px;border-radius:50%;background:#E8F7F2;display:inline-flex;align-items:center;justify-content:center;margin-bottom:14px;font-size:24px;line-height:1;">
      ✅
    </div>
    <h1 style="margin:0 0 4px;font-size:20px;font-weight:700;color:#111111;">Password changed</h1>
    <p style="margin:0;font-size:12px;color:#AAAAAA;">Your account was updated successfully</p>
  </div>

  <!-- body -->
  <div style="padding:24px 28px 28px;border-top:1px solid #F2F2F2;">

    <p style="font-size:14px;color:#555555;line-height:1.75;margin:0 0 22px;">
      Hello,<br/><br/>
      Your password has been changed. Here are the details for your security records.
    </p>

    <!-- meta rows -->
    <div style="border-radius:10px;border:1px solid #F0F0F0;overflow:hidden;margin-bottom:18px;">
      ${rowsHtml}
    </div>

    <!-- danger alert -->
    <div style="background:#FFF0F0;border:1px solid #F5C5C5;border-radius:8px;padding:13px 15px;display:flex;align-items:flex-start;gap:9px;">
      <span style="font-size:15px;flex-shrink:0;line-height:1.5;">🚨</span>
      <p style="margin:0;font-size:13px;color:#7A1C1C;line-height:1.6;">
        Not you? Contact your administrator immediately — your account may have been compromised.
      </p>
    </div>

  </div>

  <!-- footer -->
  <div style="padding:14px 28px;border-top:1px solid #F5F5F5;display:flex;align-items:center;justify-content:space-between;">
    <span style="font-size:11px;color:#CCCCCC;">AIESEC LC Thyna &nbsp;·&nbsp; Automated, do not reply</span>
    <div style="height:2px;width:28px;border-radius:2px;background:#0B9E6B;"></div>
  </div>

</div>
</div>
</body>
</html>`;

    await this.transporter.sendMail({
      from: `"AIESEC LC Thyna" <${this.config.get('MAIL_USER')}>`,
      to,
      subject: '✅ Your Password Has Been Changed',
      html,
    });

    this.logger.log(`Password changed confirmation sent to ${to}`);
  }
}
