import { Router, Request, Response } from 'express';
import { emailService, EmailData, BulkEmailData, AccountSettings } from '../services/email.service';

const router = Router();

// 단일 이메일 발송
router.post('/send', async (req: Request, res: Response) => {
  try {
    const data: EmailData = req.body;
    
    if (!data.account || !data.to || !data.subject || !data.body) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_REQUEST', message: '필수 필드가 누락되었습니다.' },
      });
    }

    const result = await emailService.sendEmail(data);
    res.json({ success: result.success, data: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      success: false,
      error: { code: 'EMAIL_SEND_ERROR', message },
    });
  }
});

// 대량 이메일 발송 (SSE - GET 요청, EventSource 호환)
router.get('/send-bulk', async (req: Request, res: Response) => {
  try {
    const dataParam = req.query.data as string;
    if (!dataParam) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_REQUEST', message: 'data 파라미터가 필요합니다.' },
      });
    }

    const data: BulkEmailData = JSON.parse(decodeURIComponent(dataParam));
    
    if (!data.account || !data.recipients || !data.template || !data.options) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_REQUEST', message: '필수 필드가 누락되었습니다.' },
      });
    }

    // SSE (Server-Sent Events)로 진행률 전송
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('Access-Control-Allow-Origin', '*');

    const result = await emailService.sendBulkEmails(data, (progress) => {
      // 퍼센트를 소수점 한 자리로 계산
      const percentage = parseFloat(((progress.sent + progress.failed) / progress.total * 100).toFixed(1));
      res.write(`data: ${JSON.stringify({ type: 'progress', data: { ...progress, percentage } })}\n\n`);
    });

    res.write(`data: ${JSON.stringify({ type: 'complete', data: result })}\n\n`);
    res.end();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.write(`data: ${JSON.stringify({ type: 'error', error: { code: 'BULK_EMAIL_SEND_ERROR', message } })}\n\n`);
    res.end();
  }
});

// 대량 이메일 발송 (POST 요청)
router.post('/send-bulk', async (req: Request, res: Response) => {
  try {
    const data: BulkEmailData = req.body;
    
    if (!data.account || !data.recipients || !data.template || !data.options) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_REQUEST', message: '필수 필드가 누락되었습니다.' },
      });
    }

    // SSE (Server-Sent Events)로 진행률 전송
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const result = await emailService.sendBulkEmails(data, (progress) => {
      const percentage = parseFloat(((progress.sent + progress.failed) / progress.total * 100).toFixed(1));
      res.write(`data: ${JSON.stringify({ type: 'progress', data: { ...progress, percentage } })}\n\n`);
    });

    res.write(`data: ${JSON.stringify({ type: 'complete', data: result })}\n\n`);
    res.end();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.write(`data: ${JSON.stringify({ type: 'error', error: { code: 'BULK_EMAIL_SEND_ERROR', message } })}\n\n`);
    res.end();
  }
});

// 대량 이메일 발송 (일반 JSON 응답 버전)
router.post('/send-bulk-simple', async (req: Request, res: Response) => {
  try {
    const data: BulkEmailData = req.body;
    
    if (!data.account || !data.recipients || !data.template || !data.options) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_REQUEST', message: '필수 필드가 누락되었습니다.' },
      });
    }

    const result = await emailService.sendBulkEmails(data);
    res.json({ success: true, data: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      success: false,
      error: { code: 'BULK_EMAIL_SEND_ERROR', message },
    });
  }
});

// 연결 테스트
router.post('/test-connection', async (req: Request, res: Response) => {
  try {
    const { account, type }: { account: AccountSettings; type: 'smtp' | 'imap' } = req.body;
    
    if (!account || !type) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_REQUEST', message: '계정 정보와 연결 유형이 필요합니다.' },
      });
    }

    const connected = await emailService.testConnection(account, type);
    res.json({ success: true, data: { connected } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      success: false,
      error: { code: 'CONNECTION_TEST_ERROR', message },
    });
  }
});

// 이메일 수신
router.post('/fetch', async (req: Request, res: Response) => {
  try {
    const { account, folder, limit }: { account: AccountSettings; folder?: string; limit?: number } = req.body;
    
    if (!account) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_REQUEST', message: '계정 정보가 필요합니다.' },
      });
    }

    const emails = await emailService.fetchEmails(account, folder, limit);
    res.json({ success: true, data: emails });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      success: false,
      error: { code: 'EMAIL_FETCH_ERROR', message },
    });
  }
});

export default router;
