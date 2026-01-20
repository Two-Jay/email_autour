import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import Imap from 'imap';
import { simpleParser } from 'mailparser';
import { storeService } from './store.service';
import type {
  EmailData,
  BulkEmailData,
  SendResult,
  BulkSendResult,
  SendProgress,
  ReceivedEmail,
  EmailRecipient,
} from '../../shared/types/email.types';
import type { EmailFetchRequest } from '../../shared/types/ipc.types';

class EmailService {
  private transporters: Map<string, Transporter> = new Map();
  private monitoringConnection: Imap | null = null;
  private monitoringInterval: NodeJS.Timeout | null = null;

  // SMTP 트랜스포터 가져오기/생성
  private async getTransporter(accountId: string): Promise<Transporter> {
    if (this.transporters.has(accountId)) {
      return this.transporters.get(accountId)!;
    }

    const account = storeService.getAccountById(accountId);
    if (!account) {
      throw new Error('계정을 찾을 수 없습니다.');
    }

    const password = storeService.decryptPassword(account.encryptedPassword);

    const transporter = nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
      auth: {
        user: account.email,
        pass: password,
      },
    });

    this.transporters.set(accountId, transporter);
    return transporter;
  }

  // 템플릿 변수 치환
  private replaceVariables(text: string, variables: Record<string, string>): string {
    let result = text;
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      result = result.replace(regex, value);
    }
    return result;
  }

  // 랜덤 딜레이
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private randomBetween(min: number, max: number): number {
    return Math.random() * (max - min) + min;
  }

  // 단일 이메일 발송
  async sendEmail(data: EmailData): Promise<SendResult> {
    const transporter = await this.getTransporter(data.accountId);
    const account = storeService.getAccountById(data.accountId);

    const mailOptions = {
      from: account?.email,
      to: data.to.join(', '),
      cc: data.cc?.join(', '),
      bcc: data.bcc?.join(', '),
      subject: data.subject,
      html: data.body,
      replyTo: data.replyTo,
      attachments: data.attachments?.map(att => ({
        filename: att.filename,
        path: att.path,
      })),
    };

    try {
      await transporter.sendMail(mailOptions);
      return {
        success: true,
        recipient: { id: '', email: data.to[0] },
        status: 'success',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return {
        success: false,
        recipient: { id: '', email: data.to[0] },
        status: 'failed',
        error: message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  // 대량 이메일 발송
  async sendBulkEmails(
    data: BulkEmailData,
    onProgress: (progress: SendProgress) => void
  ): Promise<BulkSendResult> {
    const { recipients, template, options, accountId, attachments } = data;
    const results: SendResult[] = [];
    const total = recipients.length;
    let success = 0;
    let failed = 0;

    const transporter = await this.getTransporter(accountId);
    const account = storeService.getAccountById(accountId);

    for (let i = 0; i < recipients.length; i++) {
      const recipient = recipients[i];

      // 진행률 업데이트
      onProgress({
        total,
        sent: success + failed,
        failed,
        current: recipient,
        percentage: Math.round(((i) / total) * 100),
      });

      // 랜덤 딜레이
      if (options.randomSleep && i > 0) {
        const delay = this.randomBetween(options.sleepMin, options.sleepMax) * 1000;
        await this.sleep(delay);
      }

      // 시간당 발송 제한 체크
      if (options.maxPerHour > 0) {
        // 간단한 구현: 시간당 제한에 맞게 딜레이 추가
        const minDelay = 3600000 / options.maxPerHour; // ms
        await this.sleep(minDelay);
      }

      // 변수 치환
      const subject = this.replaceVariables(template.subject, recipient.variables || {});
      const body = this.replaceVariables(template.body, recipient.variables || {});

      const mailOptions = {
        from: account?.email,
        to: recipient.email,
        subject,
        html: body,
        attachments: attachments?.map(att => ({
          filename: att.filename,
          path: att.path,
        })),
      };

      let retryCount = 0;
      let lastError: string | undefined;

      while (retryCount <= options.maxRetries) {
        try {
          await transporter.sendMail(mailOptions);
          success++;
          results.push({
            success: true,
            recipient,
            status: 'success',
            timestamp: new Date().toISOString(),
          });
          break;
        } catch (error) {
          lastError = error instanceof Error ? error.message : 'Unknown error';
          retryCount++;

          if (options.onFailure === 'stop') {
            throw new Error(`발송 실패: ${lastError}`);
          }

          if (options.onFailure === 'skip' || retryCount > options.maxRetries) {
            failed++;
            results.push({
              success: false,
              recipient,
              status: 'failed',
              error: lastError,
              timestamp: new Date().toISOString(),
              retryCount,
            });
            break;
          }

          // 재시도 전 대기
          await this.sleep(2000 * retryCount);
        }
      }
    }

    // 최종 진행률
    onProgress({
      total,
      sent: success + failed,
      failed,
      percentage: 100,
    });

    return { total, success, failed, results };
  }

  // SMTP 연결 테스트
  async testSmtpConnection(accountId: string): Promise<boolean> {
    const transporter = await this.getTransporter(accountId);
    await transporter.verify();
    return true;
  }

  // IMAP 연결 테스트
  async testImapConnection(accountId: string): Promise<boolean> {
    const account = storeService.getAccountById(accountId);
    if (!account) {
      throw new Error('계정을 찾을 수 없습니다.');
    }

    const password = storeService.decryptPassword(account.encryptedPassword);

    return new Promise((resolve, reject) => {
      const imap = new Imap({
        user: account.email,
        password,
        host: account.imap.host,
        port: account.imap.port,
        tls: account.imap.tls,
      });

      imap.once('ready', () => {
        imap.end();
        resolve(true);
      });

      imap.once('error', (err: Error) => {
        reject(err);
      });

      imap.connect();
    });
  }

  // 연결 테스트 (통합)
  async testConnection(accountId: string, type: 'smtp' | 'imap'): Promise<boolean> {
    if (type === 'smtp') {
      return this.testSmtpConnection(accountId);
    }
    return this.testImapConnection(accountId);
  }

  // 이메일 수신
  async fetchEmails(request: EmailFetchRequest): Promise<ReceivedEmail[]> {
    const account = storeService.getAccountById(request.accountId);
    if (!account) {
      throw new Error('계정을 찾을 수 없습니다.');
    }

    const password = storeService.decryptPassword(account.encryptedPassword);

    return new Promise((resolve, reject) => {
      const imap = new Imap({
        user: account.email,
        password,
        host: account.imap.host,
        port: account.imap.port,
        tls: account.imap.tls,
      });

      const emails: ReceivedEmail[] = [];

      imap.once('ready', () => {
        imap.openBox(request.folder || 'INBOX', true, (err, box) => {
          if (err) {
            imap.end();
            reject(err);
            return;
          }

          const total = box.messages.total;
          const limit = request.limit || 20;
          const offset = request.offset || 0;
          const start = Math.max(1, total - offset - limit + 1);
          const end = Math.max(1, total - offset);

          if (start > end) {
            imap.end();
            resolve([]);
            return;
          }

          const fetch = imap.seq.fetch(`${start}:${end}`, {
            bodies: '',
            struct: true,
          });

          fetch.on('message', (msg, seqno) => {
            msg.on('body', (stream) => {
              simpleParser(stream, (err, parsed) => {
                if (err) return;

                const email: ReceivedEmail = {
                  id: String(seqno),
                  messageId: parsed.messageId || '',
                  accountId: request.accountId,
                  from: {
                    email: parsed.from?.value[0]?.address || '',
                    name: parsed.from?.value[0]?.name,
                  },
                  to: parsed.to?.value.map(v => v.address || '') || [],
                  cc: parsed.cc?.value.map(v => v.address || ''),
                  subject: parsed.subject || '',
                  body: parsed.html || parsed.textAsHtml || '',
                  textBody: parsed.text,
                  attachments: parsed.attachments?.map((att, idx) => ({
                    id: String(idx),
                    filename: att.filename || 'attachment',
                    path: '',
                    size: att.size,
                    mimeType: att.contentType,
                  })) || [],
                  date: parsed.date?.toISOString() || new Date().toISOString(),
                  isRead: false,
                  flags: [],
                };

                emails.push(email);
              });
            });
          });

          fetch.once('error', (err) => {
            imap.end();
            reject(err);
          });

          fetch.once('end', () => {
            imap.end();
            resolve(emails.reverse());
          });
        });
      });

      imap.once('error', (err: Error) => {
        reject(err);
      });

      imap.connect();
    });
  }

  // 모니터링 시작
  async startMonitoring(
    accountId: string,
    onNewMail: (mail: ReceivedEmail) => void
  ): Promise<void> {
    if (this.monitoringConnection) {
      this.stopMonitoring();
    }

    const account = storeService.getAccountById(accountId);
    if (!account) {
      throw new Error('계정을 찾을 수 없습니다.');
    }

    const settings = storeService.getSettings();
    const interval = settings.monitoring.interval * 60 * 1000; // 분 -> ms

    // 주기적으로 새 메일 체크
    const checkNewMails = async () => {
      try {
        const emails = await this.fetchEmails({ accountId, limit: 5 });
        // 새 메일 알림 (간단한 구현 - 실제로는 마지막 체크 시간과 비교 필요)
        for (const email of emails) {
          onNewMail(email);
        }
      } catch (error) {
        console.error('모니터링 오류:', error);
      }
    };

    this.monitoringInterval = setInterval(checkNewMails, interval);
    await checkNewMails(); // 즉시 한 번 체크
  }

  // 모니터링 중지
  stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    if (this.monitoringConnection) {
      this.monitoringConnection.end();
      this.monitoringConnection = null;
    }
  }
}

export const emailService = new EmailService();
