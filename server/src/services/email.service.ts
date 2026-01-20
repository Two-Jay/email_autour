import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import Imap from 'imap';
import { simpleParser } from 'mailparser';

// Types
export interface AccountSettings {
  id: string;
  name: string;
  senderName?: string; // 발신자 이름 (From 헤더에 표시)
  email: string;
  password: string; // 평문 비밀번호 (클라이언트에서 전송)
  smtp: {
    host: string;
    port: number;
    secure: boolean;
  };
  imap: {
    host: string;
    port: number;
    tls: boolean;
  };
}

export interface EmailAttachment {
  filename: string;
  path?: string;
  content?: string; // base64
  contentType?: string;
}

export interface EmailData {
  account: AccountSettings;
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
  attachments?: EmailAttachment[];
  replyTo?: string;
  // 수신자별 변수 (이메일 주소를 키로)
  recipientVariables?: Record<string, Record<string, string>>;
}

export interface EmailRecipient {
  id: string;
  email: string;
  name?: string;
  variables?: Record<string, string>;
}

export interface EmailTemplate {
  subject: string;
  body: string;
}

export interface SendOptions {
  randomSleep: boolean;
  sleepMin: number;
  sleepMax: number;
  maxPerHour: number;
  onFailure: 'retry' | 'skip' | 'stop';
  maxRetries: number;
}

export interface BulkEmailData {
  account: AccountSettings;
  recipients: EmailRecipient[];
  template: EmailTemplate;
  attachments?: EmailAttachment[];
  options: SendOptions;
  cc?: string[];
  bcc?: string[];
}

export interface SendResult {
  success: boolean;
  recipient: { id: string; email: string };
  status: 'success' | 'failed';
  error?: string;
  timestamp: string;
  retryCount?: number;
}

export interface BulkSendResult {
  total: number;
  success: number;
  failed: number;
  results: SendResult[];
}

export interface SendProgress {
  total: number;
  sent: number;
  failed: number;
  current?: EmailRecipient;
  percentage: number;
}

export interface ReceivedEmail {
  id: string;
  messageId: string;
  from: { email: string; name?: string };
  to: string[];
  cc?: string[];
  subject: string;
  body: string;
  textBody?: string;
  attachments: EmailAttachment[];
  date: string;
  isRead: boolean;
}

class EmailService {
  private transporters: Map<string, Transporter> = new Map();
  private activeImapConnections: Set<Imap> = new Set();

  // SMTP 트랜스포터 생성
  private createTransporter(account: AccountSettings): Transporter {
    const key = `${account.email}-${account.smtp.host}`;
    
    if (this.transporters.has(key)) {
      return this.transporters.get(key)!;
    }

    console.log('📧 SMTP 설정:', {
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
    });

    const transporter = nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
      auth: {
        user: account.email,
        pass: account.password,
      },
      tls: {
        rejectUnauthorized: false,
        minVersion: 'TLSv1.2',
      },
    });

    this.transporters.set(key, transporter);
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

  // HTML을 이메일 친화적으로 정규화 (일관된 개행 처리)
  private normalizeHtmlForEmail(html: string): string {
    let normalized = html;
    
    // 빈 <p> 태그에 &nbsp; 추가하여 높이 유지 (여러 개행 지원)
    normalized = normalized.replace(/<p><\/p>/gi, '<p>&nbsp;</p>');
    normalized = normalized.replace(/<p>\s*<\/p>/gi, '<p>&nbsp;</p>');
    
    // <p> 태그에 인라인 스타일 추가 (이메일 클라이언트 간 일관성)
    normalized = normalized.replace(
      /<p(?![^>]*style)([^>]*)>/gi,
      '<p style="margin: 0; min-height: 1.4em; line-height: 1.6;"$1>'
    );
    
    // 이미 style이 있는 <p> 태그에 min-height 추가
    normalized = normalized.replace(
      /<p([^>]*?)style="([^"]*)"([^>]*)>/gi,
      (match, before, style, after) => {
        if (!style.includes('min-height')) {
          return `<p${before}style="${style}; min-height: 1.4em;"${after}>`;
        }
        return match;
      }
    );
    
    // <br> 태그 정규화
    normalized = normalized.replace(/<br\s*\/?>/gi, '<br />');
    
    // <hr> 태그에 인라인 스타일 추가 (구분선)
    normalized = normalized.replace(
      /<hr\s*\/?>/gi,
      '<hr style="border: none; border-top: 2px solid #ddd; margin: 1.5em 0;" />'
    );
    
    // <ul> 태그에 인라인 스타일 추가 (글머리 기호)
    normalized = normalized.replace(
      /<ul(?![^>]*style)([^>]*)>/gi,
      '<ul style="list-style-type: disc; margin: 0 0 1em 0; padding-left: 1.5em;"$1>'
    );
    
    // <ol> 태그에 인라인 스타일 추가 (번호 목록)
    normalized = normalized.replace(
      /<ol(?![^>]*style)([^>]*)>/gi,
      '<ol style="list-style-type: decimal; margin: 0 0 1em 0; padding-left: 1.5em;"$1>'
    );
    
    // <li> 태그에 인라인 스타일 추가
    normalized = normalized.replace(
      /<li(?![^>]*style)([^>]*)>/gi,
      '<li style="margin-bottom: 0.25em; display: list-item;"$1>'
    );
    
    // 이메일용 기본 래퍼 추가
    if (!normalized.includes('<html') && !normalized.includes('<body')) {
      normalized = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #333;">
          ${normalized}
        </div>
      `.trim();
    }
    
    return normalized;
  }

  // Base64 인라인 이미지를 CID 첨부파일로 변환
  private extractInlineImages(html: string): { 
    html: string; 
    attachments: nodemailer.SendMailOptions['attachments'];
  } {
    const attachments: nodemailer.SendMailOptions['attachments'] = [];
    let imageCounter = 0;
    
    // 먼저 HTML 정규화
    let processedHtml = this.normalizeHtmlForEmail(html);
    
    // data:image URL을 찾아서 CID로 변환
    processedHtml = processedHtml.replace(
      /src=["']data:image\/(png|jpeg|jpg|gif|webp);base64,([^"']+)["']/gi,
      (match, mimeType, base64Data) => {
        imageCounter++;
        const cid = `inline_image_${imageCounter}_${Date.now()}`;
        const filename = `image_${imageCounter}.${mimeType === 'jpeg' ? 'jpg' : mimeType}`;
        
        attachments.push({
          filename,
          content: Buffer.from(base64Data, 'base64'),
          contentType: `image/${mimeType}`,
          cid,
          contentDisposition: 'inline',
        });
        
        return `src="cid:${cid}"`;
      }
    );
    
    return { html: processedHtml, attachments };
  }

  // 단일 이메일 발송 (여러 수신자는 개별 발송)
  async sendEmail(data: EmailData): Promise<SendResult> {
    const transporter = this.createTransporter(data.account);
    
    // 기존 첨부파일 (인라인 이미지는 수신자별로 처리)
    const baseAttachments = data.attachments?.map(att => ({
      filename: att.filename,
      path: att.path,
      content: att.content ? Buffer.from(att.content, 'base64') : undefined,
      contentType: att.contentType,
    })) || [];

    // 여러 수신자가 있으면 각각 개별 발송 (수신자끼리 서로 안 보이도록)
    const recipients = data.to;
    let successCount = 0;
    let lastError: string | undefined;

    for (const recipient of recipients) {
      // 수신자별 변수 치환
      const variables = data.recipientVariables?.[recipient] || {};
      const personalizedSubject = this.replaceVariables(data.subject, variables);
      const personalizedBody = this.replaceVariables(data.body, variables);
      
      // 인라인 이미지 처리 (변수 치환 후)
      const { html: processedHtml, attachments: inlineAttachments } = this.extractInlineImages(personalizedBody);

      // 기존 첨부파일과 인라인 이미지 첨부파일 합치기
      const allAttachments = [
        ...baseAttachments,
        ...(inlineAttachments || []),
      ];

      const mailOptions: nodemailer.SendMailOptions = {
        from: `"${data.account.senderName || data.account.name}" <${data.account.email}>`,
        to: recipient, // 개별 수신자에게만 발송
        cc: data.cc?.join(', '), // 참조
        bcc: data.bcc?.join(', '), // 숨은 참조
        subject: personalizedSubject,
        html: processedHtml,
        replyTo: data.replyTo,
        attachments: allAttachments.length > 0 ? allAttachments : undefined,
      };

      try {
        await transporter.sendMail(mailOptions);
        successCount++;
        console.log(`✅ 발송 성공: ${recipient}`);
      } catch (error) {
        lastError = error instanceof Error ? error.message : 'Unknown error';
        console.error(`❌ 발송 실패: ${recipient}`, lastError);
      }
    }

    // 모든 수신자에게 성공했으면 success, 하나라도 실패하면 결과에 반영
    if (successCount === recipients.length) {
      return {
        success: true,
        recipient: { id: '', email: recipients.join(', ') },
        status: 'success',
        timestamp: new Date().toISOString(),
      };
    } else if (successCount > 0) {
      return {
        success: true,
        recipient: { id: '', email: recipients.join(', ') },
        status: 'success',
        error: `${recipients.length - successCount}명 발송 실패`,
        timestamp: new Date().toISOString(),
      };
    } else {
      return {
        success: false,
        recipient: { id: '', email: recipients.join(', ') },
        status: 'failed',
        error: lastError,
        timestamp: new Date().toISOString(),
      };
    }
  }

  // 대량 이메일 발송
  async sendBulkEmails(
    data: BulkEmailData,
    onProgress?: (progress: SendProgress) => void
  ): Promise<BulkSendResult> {
    const { account, recipients, template, options, attachments, cc, bcc } = data;
    const results: SendResult[] = [];
    const total = recipients.length;
    let success = 0;
    let failed = 0;

    const transporter = this.createTransporter(account);

    for (let i = 0; i < recipients.length; i++) {
      const recipient = recipients[i];

      // 진행률 업데이트
      if (onProgress) {
        onProgress({
          total,
          sent: success + failed,
          failed,
          current: recipient,
          percentage: Math.round((i / total) * 100),
        });
      }

      // 랜덤 딜레이
      if (options.randomSleep && i > 0) {
        const delay = this.randomBetween(options.sleepMin, options.sleepMax) * 1000;
        await this.sleep(delay);
      }

      // 시간당 발송 제한 체크
      if (options.maxPerHour > 0) {
        const minDelay = 3600000 / options.maxPerHour;
        await this.sleep(minDelay);
      }

      // 변수 치환 (name 필드를 '이름' 변수로 자동 포함)
      const variables = {
        이름: recipient.name || '',
        이메일: recipient.email || '',
        ...recipient.variables,
      };
      const subject = this.replaceVariables(template.subject, variables);
      const body = this.replaceVariables(template.body, variables);

      // 인라인 이미지 처리
      const { html: processedHtml, attachments: inlineAttachments } = this.extractInlineImages(body);

      // 기존 첨부파일과 인라인 이미지 첨부파일 합치기
      const allAttachments = [
        ...(attachments?.map(att => ({
          filename: att.filename,
          path: att.path,
          content: att.content ? Buffer.from(att.content, 'base64') : undefined,
          contentType: att.contentType,
        })) || []),
        ...(inlineAttachments || []),
      ];

      const mailOptions: nodemailer.SendMailOptions = {
        from: `"${account.senderName || account.name}" <${account.email}>`,
        to: recipient.email,
        cc: cc?.join(', '),
        bcc: bcc?.join(', '),
        subject,
        html: processedHtml,
        attachments: allAttachments.length > 0 ? allAttachments : undefined,
      };

      let retryCount = 0;
      let lastError: string | undefined;

      while (retryCount <= options.maxRetries) {
        try {
          await transporter.sendMail(mailOptions);
          success++;
          results.push({
            success: true,
            recipient: { id: recipient.id, email: recipient.email },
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
              recipient: { id: recipient.id, email: recipient.email },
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
    if (onProgress) {
      onProgress({
        total,
        sent: success + failed,
        failed,
        percentage: 100,
      });
    }

    return { total, success, failed, results };
  }

  // SMTP 연결 테스트
  async testSmtpConnection(account: AccountSettings): Promise<boolean> {
    const transporter = this.createTransporter(account);
    await transporter.verify();
    return true;
  }

  // IMAP 연결 테스트
  async testImapConnection(account: AccountSettings): Promise<boolean> {
    return new Promise((resolve, reject) => {
      const imap = new Imap({
        user: account.email,
        password: account.password,
        host: account.imap.host,
        port: account.imap.port,
        tls: account.imap.tls,
      });

      this.activeImapConnections.add(imap);

      imap.once('ready', () => {
        imap.end();
        this.activeImapConnections.delete(imap);
        resolve(true);
      });

      imap.once('error', (err: Error) => {
        this.activeImapConnections.delete(imap);
        reject(err);
      });

      imap.connect();
    });
  }

  // 연결 테스트
  async testConnection(account: AccountSettings, type: 'smtp' | 'imap'): Promise<boolean> {
    if (type === 'smtp') {
      return this.testSmtpConnection(account);
    }
    return this.testImapConnection(account);
  }

  // 이메일 수신
  async fetchEmails(account: AccountSettings, folder = 'INBOX', limit = 20): Promise<ReceivedEmail[]> {
    return new Promise((resolve, reject) => {
      const imap = new Imap({
        user: account.email,
        password: account.password,
        host: account.imap.host,
        port: account.imap.port,
        tls: account.imap.tls,
      });

      this.activeImapConnections.add(imap);
      const emails: ReceivedEmail[] = [];

      const cleanupAndResolve = (result: ReceivedEmail[]) => {
        this.activeImapConnections.delete(imap);
        resolve(result);
      };

      const cleanupAndReject = (err: Error) => {
        this.activeImapConnections.delete(imap);
        reject(err);
      };

      imap.once('ready', () => {
        imap.openBox(folder, true, (err, box) => {
          if (err) {
            imap.end();
            cleanupAndReject(err);
            return;
          }

          const total = box.messages.total;
          const start = Math.max(1, total - limit + 1);
          const end = total;

          if (start > end) {
            imap.end();
            cleanupAndResolve([]);
            return;
          }

          const fetch = imap.seq.fetch(`${start}:${end}`, {
            bodies: '',
            struct: true,
          });

          fetch.on('message', (msg, seqno) => {
            msg.on('body', (stream) => {
              simpleParser(stream, (parseErr, parsed) => {
                if (parseErr) return;

                const email: ReceivedEmail = {
                  id: String(seqno),
                  messageId: parsed.messageId || '',
                  from: {
                    email: parsed.from?.value[0]?.address || '',
                    name: parsed.from?.value[0]?.name,
                  },
                  to: parsed.to?.value.map(v => v.address || '') || [],
                  cc: parsed.cc?.value.map(v => v.address || ''),
                  subject: parsed.subject || '',
                  body: parsed.html || parsed.textAsHtml || '',
                  textBody: parsed.text,
                  attachments: parsed.attachments?.map((att) => ({
                    filename: att.filename || 'attachment',
                    contentType: att.contentType,
                  })) || [],
                  date: parsed.date?.toISOString() || new Date().toISOString(),
                  isRead: false,
                };

                emails.push(email);
              });
            });
          });

          fetch.once('error', (fetchErr) => {
            imap.end();
            cleanupAndReject(fetchErr);
          });

          fetch.once('end', () => {
            imap.end();
            cleanupAndResolve(emails.reverse());
          });
        });
      });

      imap.once('error', (err: Error) => {
        cleanupAndReject(err);
      });

      imap.connect();
    });
  }

  // 자원 정리 (서버 종료 시 호출)
  async cleanup(): Promise<void> {
    console.log('🧹 이메일 서비스 자원 정리 시작...');

    // SMTP 트랜스포터 종료
    for (const [key, transporter] of this.transporters) {
      try {
        transporter.close();
        console.log(`  ✓ SMTP 트랜스포터 종료: ${key}`);
      } catch (error) {
        console.error(`  ✗ SMTP 트랜스포터 종료 실패: ${key}`, error);
      }
    }
    this.transporters.clear();

    // 활성 IMAP 연결 종료
    for (const imap of this.activeImapConnections) {
      try {
        imap.end();
        console.log('  ✓ IMAP 연결 종료');
      } catch (error) {
        console.error('  ✗ IMAP 연결 종료 실패', error);
      }
    }
    this.activeImapConnections.clear();

    console.log('🧹 이메일 서비스 자원 정리 완료');
  }
}

export const emailService = new EmailService();
