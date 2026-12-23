import { Logger } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import { MailService } from './mail.service';

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));

describe('MailService', () => {
  const env = { ...process.env };
  const message = {
    to: 'lan@gmail.com',
    subject: 'Đặt lại mật khẩu',
    text: 'link: http://x/reset-password?token=BI_MAT',
  };

  afterEach(() => {
    process.env = { ...env };
    jest.restoreAllMocks();
    (createTransport as jest.Mock).mockReset();
  });

  it('thiếu cấu hình Gmail khi dev: chỉ ghi log nội dung, không gửi', async () => {
    delete process.env.GMAIL_USER;
    delete process.env.GMAIL_APP_PASSWORD;
    process.env.NODE_ENV = 'development';
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    await new MailService().send(message);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('BI_MAT'));
    expect(createTransport).not.toHaveBeenCalled();
  });

  it('thiếu cấu hình Gmail ở production: cảnh báo nhưng không lộ nội dung', async () => {
    delete process.env.GMAIL_USER;
    process.env.GMAIL_APP_PASSWORD = 'x';
    process.env.NODE_ENV = 'production';
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    await new MailService().send(message);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).not.toContain('BI_MAT');
    expect(log).not.toHaveBeenCalled();
  });

  it('đủ cấu hình: gửi qua Gmail với tên spa ở From', async () => {
    process.env.GMAIL_USER = 'spa@gmail.com';
    process.env.GMAIL_APP_PASSWORD = 'app-pass';
    const sendMail = jest.fn().mockResolvedValue({});
    (createTransport as jest.Mock).mockReturnValue({ sendMail });
    await new MailService().send(message);
    expect(createTransport).toHaveBeenCalledWith({
      service: 'gmail',
      auth: { user: 'spa@gmail.com', pass: 'app-pass' },
    });
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: '"Anh Thơ Beauty & Spa" <spa@gmail.com>',
        to: 'lan@gmail.com',
        subject: 'Đặt lại mật khẩu',
      }),
    );
  });
});
