import { Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

/**
 * Gửi email qua Gmail (cần GMAIL_USER + GMAIL_APP_PASSWORD trong be/.env).
 * Thiếu cấu hình thì chỉ ghi log: khi dev, nội dung email (kể cả link đặt lại mật khẩu) hiện ở console.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter?: Transporter;

  async send(m: MailMessage): Promise<void> {
    const user = process.env.GMAIL_USER;
    const pass = process.env.GMAIL_APP_PASSWORD;
    if (!user || !pass) {
      if (process.env.NODE_ENV === 'production') {
        // Không ghi nội dung ra log production: có thể chứa link đặt lại mật khẩu.
        this.logger.warn(
          `Chưa cấu hình Gmail, không gửi được email "${m.subject}".`,
        );
      } else {
        this.logger.log(
          `[email chưa gửi] Tới: ${m.to}\nTiêu đề: ${m.subject}\n${m.text}`,
        );
      }
      return;
    }
    this.transporter ??= createTransport({
      service: 'gmail',
      auth: { user, pass },
    });
    await this.transporter.sendMail({
      from: `"Anh Thơ Beauty & Spa" <${user}>`,
      to: m.to,
      subject: m.subject,
      text: m.text,
      html: m.html,
    });
  }
}
