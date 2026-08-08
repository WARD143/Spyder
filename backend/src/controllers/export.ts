import { Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';
import { ValidationError, AuthorizationError, DatabaseError } from '../utils/errors';
import { UsageAnalyticsService } from '../services/UsageAnalyticsService';

/**
 * Helper to convert array of objects to CSV string
 */
function convertToCSV(data: any[]): string {
  if (data.length === 0) return '';
  const headers = Object.keys(data[0]);
  const csvRows = [headers.join(',')];

  for (const row of data) {
    const values = headers.map(header => {
      const val = row[header];
      const escaped = ('' + (val ?? '')).replace(/"/g, '\\"');
      return `"${escaped}"`;
    });
    csvRows.push(values.join(','));
  }
  return csvRows.join('\n');
}

/**
 * Helper to convert data into an HTML PDF printable report
 */
function convertToHTMLReport(title: string, headers: string[], rows: any[][]): string {
  const tableHeaders = headers.map(h => `<th style="padding: 10px; border-bottom: 2px solid #374151; text-align: left; color: #9ca3af; font-family: monospace; font-size: 11px; text-transform: uppercase;">${h}</th>`).join('');
  
  const tableRows = rows.map(row => {
    const cols = row.map(val => `<td style="padding: 12px 10px; border-bottom: 1px solid #1f2937; color: #f3f4f6; font-size: 13px;">${val}</td>`).join('');
    return `<tr>${cols}</tr>`;
  }).join('');

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <title>${title}</title>
        <style>
          body {
            background-color: #0b0f19;
            color: #f3f4f6;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            margin: 0;
            padding: 40px;
          }
          .header {
            margin-bottom: 30px;
            border-bottom: 1px solid #1f2937;
            padding-bottom: 20px;
          }
          .title {
            font-size: 24px;
            font-weight: 700;
            color: #22d3ee;
            font-family: monospace;
            letter-spacing: -0.5px;
          }
          .subtitle {
            font-size: 12px;
            color: #9ca3af;
            margin-top: 5px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }
          .print-btn {
            background-color: #22d3ee;
            color: #090a16;
            border: none;
            padding: 8px 16px;
            font-weight: bold;
            font-family: monospace;
            cursor: pointer;
            border-radius: 4px;
            margin-bottom: 20px;
          }
          @media print {
            .print-btn {
              display: none;
            }
            body {
              padding: 0;
            }
          }
        </style>
      </head>
      <body>
        <button class="print-btn" onclick="window.print()">Print to PDF / Save</button>
        <div class="header">
          <div class="title">AETHER REGISTRY - EXPORT SYSTEM</div>
          <div class="subtitle">${title} | Exported at ${new Date().toLocaleString()}</div>
        </div>
        <table>
          <thead>
            <tr>${tableHeaders}</tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </body>
    </html>
  `;
}

/**
 * GET /exports/:type
 * Formats: CSV, HTML (Print to PDF)
 * Types: payments, transactions, invocations, analytics
 */
export async function handleDataExport(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }

    const { type } = req.params;
    const { format = 'csv' } = req.query;

    const exportFormat = ('' + format).toLowerCase();
    if (exportFormat !== 'csv' && exportFormat !== 'pdf') {
      return next(new ValidationError('Supported export formats are "csv" or "pdf" (Print HTML)'));
    }

    let rawData: any[] = [];
    let title = '';
    let headers: string[] = [];
    let htmlRows: any[][] = [];

    if (type === 'payments') {
      title = 'Payments Register Report';
      
      // Fetch user specific payments
      let payments;
      if (req.user.role === 'ADMIN') {
        payments = await prisma.payment.findMany({
          include: { service: true, status: true, user: { select: { email: true } } },
          orderBy: { createdAt: 'desc' }
        });
      } else if (req.user.role === 'PROVIDER') {
        payments = await prisma.payment.findMany({
          where: { service: { providerProfile: { userId: req.user.id } } },
          include: { service: true, status: true, user: { select: { email: true } } },
          orderBy: { createdAt: 'desc' }
        });
      } else {
        payments = await prisma.payment.findMany({
          where: { userId: req.user.id },
          include: { service: true, status: true },
          orderBy: { createdAt: 'desc' }
        });
      }

      rawData = payments.map(p => ({
        id: p.id,
        service: p.service.name,
        buyerEmail: (p as any).user?.email || 'N/A',
        amount: (p.amount / BigInt(1000000)).toString() + ' ALGO',
        currency: p.currency,
        status: p.status.name,
        txHash: p.txHash || 'N/A',
        timestamp: p.createdAt.toISOString()
      }));

      headers = ['ID', 'Service Name', 'Buyer Email', 'Amount', 'Currency', 'Status', 'Tx Hash', 'Timestamp'];
      htmlRows = rawData.map(d => [d.id, d.service, d.buyerEmail, d.amount, d.currency, d.status, d.txHash, d.timestamp]);

    } else if (type === 'transactions') {
      title = 'On-Chain Transactions Registry';

      let txs;
      if (req.user.role === 'ADMIN') {
        txs = await prisma.blockchainTransaction.findMany({
          orderBy: { createdAt: 'desc' }
        });
      } else {
        // Find user connected wallets
        const wallets = await prisma.wallet.findMany({ where: { userId: req.user.id } });
        const addresses = wallets.map(w => w.address);
        txs = await prisma.blockchainTransaction.findMany({
          where: {
            OR: [
              { senderAddress: { in: addresses } },
              { receiverAddress: { in: addresses } }
            ]
          },
          orderBy: { createdAt: 'desc' }
        });
      }

      rawData = txs.map(tx => ({
        id: tx.id,
        txHash: tx.txHash,
        sender: tx.senderAddress,
        receiver: tx.receiverAddress,
        amount: (tx.amount / BigInt(1000000)).toString() + ' ALGO',
        status: tx.status,
        timestamp: tx.createdAt.toISOString()
      }));

      headers = ['ID', 'Transaction Hash', 'Sender Wallet', 'Receiver Wallet', 'Amount', 'Status', 'Timestamp'];
      htmlRows = rawData.map(d => [d.id, d.txHash, d.sender, d.receiver, d.amount, d.status, d.timestamp]);

    } else if (type === 'invocations') {
      title = 'API Gateway Invocations Log';

      let logs;
      if (req.user.role === 'ADMIN') {
        logs = await prisma.invocationLog.findMany({
          include: { service: true, user: { select: { email: true } } },
          orderBy: { createdAt: 'desc' },
          take: 100
        });
      } else if (req.user.role === 'PROVIDER') {
        logs = await prisma.invocationLog.findMany({
          where: { providerId: req.user.id },
          include: { service: true, user: { select: { email: true } } },
          orderBy: { createdAt: 'desc' },
          take: 100
        });
      } else {
        logs = await prisma.invocationLog.findMany({
          where: { userId: req.user.id },
          include: { service: true },
          orderBy: { createdAt: 'desc' },
          take: 100
        });
      }

      rawData = logs.map(l => ({
        id: l.id,
        service: l.service.name,
        callerEmail: (l as any).user?.email || 'API Key Agent',
        endpoint: l.endpoint,
        method: l.method,
        statusCode: l.statusCode,
        latency: l.responseTimeMs.toString() + 'ms',
        timestamp: l.createdAt.toISOString()
      }));

      headers = ['ID', 'Service Name', 'Caller', 'Endpoint URL', 'Method', 'Status Code', 'Latency', 'Timestamp'];
      htmlRows = rawData.map(d => [d.id, d.service, d.callerEmail, d.endpoint, d.method, d.statusCode, d.latency, d.timestamp]);

    } else if (type === 'analytics') {
      title = 'Dashboard Performance Analytics Summary';

      let metrics;
      if (req.user.role === 'ADMIN') {
        metrics = await UsageAnalyticsService.getSystemMetrics();
        rawData = [
          { metric: 'Total Request Count', value: metrics.totalRequests.toString() },
          { metric: 'Average Response Latency', value: metrics.averageResponseTimeMs.toString() + 'ms' },
          { metric: 'Error Rate', value: metrics.errorRatePercent.toString() + '%' },
          { metric: 'Total Registered API Keys', value: metrics.totalKeys.toString() },
          { metric: 'Total Services Catalog Count', value: metrics.totalServices.toString() }
        ];
      } else if (req.user.role === 'PROVIDER') {
        metrics = await UsageAnalyticsService.getProviderMetrics(req.user.id);
        rawData = [
          { metric: 'Total Request Count', value: metrics.summary.totalRequests.toString() },
          { metric: 'Average Latency', value: metrics.summary.averageResponseTimeMs.toString() + 'ms' },
          { metric: 'Error Rate', value: metrics.summary.errorRatePercent.toString() + '%' },
          { metric: 'Unique Consumers Connected', value: metrics.summary.uniqueConsumers.toString() },
          { metric: 'Total Revenue Generated', value: (parseFloat(metrics.summary.totalRequests.toString()) * 10).toString() + ' ALGO' } // Simulated estimation
        ];
      } else {
        metrics = await UsageAnalyticsService.getAgentMetrics(req.user.id);
        rawData = [
          { metric: 'Total Invocations Count', value: metrics.summary.totalRequests.toString() },
          { metric: 'Average Response Time', value: metrics.summary.averageResponseTimeMs.toString() + 'ms' },
          { metric: 'Error Rate', value: metrics.summary.errorRatePercent.toString() + '%' },
          { metric: 'Active Subscriptions Count', value: metrics.accessibleServices.length.toString() }
        ];
      }

      headers = ['Performance Indicator Key', 'Aggregate Metric Value'];
      htmlRows = rawData.map(d => [d.metric, d.value]);

    } else {
      return next(new ValidationError(`Unsupported export target parameter: ${type}`));
    }

    // 5. Send Formatted Payload
    if (exportFormat === 'csv') {
      const csvStr = convertToCSV(rawData);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="aether_${type}_export.csv"`);
      return res.status(200).send(csvStr);
    } else {
      // PDF HTML version
      const htmlStr = convertToHTMLReport(title, headers, htmlRows);
      res.setHeader('Content-Type', 'text/html');
      return res.status(200).send(htmlStr);
    }

  } catch (err) {
    return next(new DatabaseError('Error occurred generating data export', err));
  }
}
