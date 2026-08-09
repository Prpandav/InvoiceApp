
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
// @ts-ignore -- this library doesn't ship its own TypeScript types
import qrcode from 'qrcode-generator';
import { getTransactionWithItems } from '../database/transactions';

// TEMPORARY: hardcoded business info. This becomes a real editable
// Settings screen later (SRS FR 8.1) — not built yet, so we're
// hardcoding it here just to get PDFs working end to end.
const BUSINESS_PROFILE = {
  name: 'My Shop',
  upiId: 'shopowner@upi',
};

export async function generateAndShareInvoice(transactionId: string) {
  const { transaction, items } = getTransactionWithItems(transactionId);

  // Build the UPI payment string (FR 4.2) and turn it into a QR code,
  // rendered directly as SVG markup so it can sit inside the HTML below
  const upiString = `upi://pay?pa=${BUSINESS_PROFILE.upiId}&am=${(transaction.grand_total / 100).toFixed(2)}&cu=INR`;
  const qr = qrcode(0, 'M');
  qr.addData(upiString);
  qr.make();
  const qrSvg = qr.createSvgTag({ cellSize: 4, margin: 4 });

  // Build one HTML table row per line item
  const itemRows = items
    .map(
      (item) => `
      <tr>
        <td style="padding:6px;">${item.product_name}</td>
        <td style="padding:6px; text-align:center;">${item.quantity}</td>
        <td style="padding:6px; text-align:right;">₹${(item.unit_price / 100).toFixed(2)}</td>
        <td style="padding:6px; text-align:right;">₹${(item.total / 100).toFixed(2)}</td>
      </tr>`
    )
    .join('');

  // The full invoice as an HTML string. This is literally a tiny webpage —
  // expo-print renders it to PDF exactly like a browser would print it.
  const html = `
    <html>
      <body style="font-family: Helvetica; padding: 24px; color: #000;">
        <h1 style="margin-bottom: 4px;">${BUSINESS_PROFILE.name}</h1>
        <p style="color: #555; margin-top: 0;">Invoice #${transaction.id.slice(0, 8).toUpperCase()}</p>
        <p>Date: ${transaction.date}</p>
        <p>Bill To: ${transaction.party_name ?? 'Cash Sale'} ${transaction.party_phone ? `(${transaction.party_phone})` : ''}</p>

        <table width="100%" style="border-collapse: collapse; margin-top: 16px; border-top: 2px solid #000; border-bottom: 1px solid #ccc;">
          <tr style="border-bottom: 1px solid #000; font-weight: bold;">
            <td style="padding:6px;">Item</td>
            <td style="padding:6px; text-align:center;">Qty</td>
            <td style="padding:6px; text-align:right;">Rate</td>
            <td style="padding:6px; text-align:right;">Amount</td>
          </tr>
          ${itemRows}
        </table>

        <div style="margin-top: 16px; text-align: right;">
          <p>Subtotal: ₹${(transaction.subtotal / 100).toFixed(2)}</p>
          <p>Tax: ₹${((transaction.grand_total - transaction.subtotal) / 100).toFixed(2)}</p>
          <p style="font-weight: bold; font-size: 18px;">Total: ₹${(transaction.grand_total / 100).toFixed(2)}</p>
        </div>

        <div style="margin-top: 24px;">
          <p>Scan to pay via UPI:</p>
          ${qrSvg}
        </div>
      </body>
    </html>
  `;

  // Render the HTML string into an actual PDF file on the phone
  const { uri } = await Print.printToFileAsync({ html });

  // Hand that file off to the phone's native Share sheet (WhatsApp, Drive, etc. — FR 5.3)
  await Sharing.shareAsync(uri, {
    mimeType: 'application/pdf',
    dialogTitle: 'Share Invoice',
  });
}