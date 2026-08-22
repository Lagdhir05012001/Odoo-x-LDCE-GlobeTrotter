const nodemailer = require('nodemailer');

// Create reusable transporter
let transporter = null;

const getTransporter = async () => {
  if (transporter) return transporter;

  // Check if custom SMTP is provided in env
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_PORT == 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
    console.log('[Mailer] Using custom SMTP server configuration.');
    return transporter;
  }

  // If user configured Gmail
  if (process.env.GMAIL_USER && process.env.GMAIL_PASS) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_PASS
      }
    });
    console.log('[Mailer] Using Gmail SMTP configuration.');
    return transporter;
  }

  // Fallback: Create test account with ethereal or local transporter
  try {
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
    console.log(`[Mailer] Initialized Ethereal Test SMTP (${testAccount.user})`);
    return transporter;
  } catch (err) {
    console.warn('[Mailer] Could not connect to Ethereal, using mock transporter:', err.message);
    transporter = {
      sendMail: async (options) => {
        console.log(`[Mock Mailer] Email simulated for ${options.to}: ${options.subject}`);
        return { messageId: 'simulated-' + Date.now(), previewUrl: null };
      }
    };
    return transporter;
  }
};

/**
 * Send Trip Creation Confirmation Email
 */
const sendTripCreatedEmail = async ({ toEmail, userName, tripName, startDate, endDate, budget, description, shareUrl }) => {
  try {
    const mailer = await getTransporter();

    const fromAddress = process.env.SMTP_FROM || '"GlobeTrotter Travel" <no-reply@globetrotter.com>';
    
    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0a0f1d; color: #f8fafc; margin: 0; padding: 20px; }
        .card { max-width: 600px; margin: 0 auto; background: #121829; border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
        .header { background: linear-gradient(135deg, #6366f1 0%, #06b6d4 100%); padding: 30px 20px; text-align: center; color: white; }
        .header h1 { margin: 0; font-size: 26px; font-weight: 800; }
        .header p { margin: 6px 0 0 0; opacity: 0.9; font-size: 14px; }
        .content { padding: 30px 25px; }
        .trip-box { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 20px; margin: 20px 0; }
        .trip-title { font-size: 20px; font-weight: 700; color: #38bdf8; margin-top: 0; }
        .detail-row { display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 14px; border-bottom: 1px solid rgba(255,255,255,0.04); padding-bottom: 8px; }
        .detail-label { color: #94a3b8; }
        .detail-value { font-weight: 600; color: #f8fafc; }
        .cta-btn { display: inline-block; background: linear-gradient(135deg, #6366f1 0%, #06b6d4 100%); color: #ffffff !important; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-weight: 700; text-align: center; margin: 20px 0; }
        .footer { text-align: center; font-size: 12px; color: #64748b; padding: 20px; border-top: 1px solid rgba(255,255,255,0.05); }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="header">
          <h1>✈️ Journey Initialized!</h1>
          <p>Your new itinerary has been generated on GlobeTrotter</p>
        </div>
        <div class="content">
          <p style="font-size: 16px; line-height: 1.6;">Hello <strong>${userName || 'Adventurer'}</strong>,</p>
          <p style="color: #94a3b8; font-size: 14px; line-height: 1.6;">
            Awesome news! Your trip <strong>"${tripName}"</strong> has been successfully created and saved to your account.
          </p>

          <div class="trip-box">
            <h3 class="trip-title">🗺️ ${tripName}</h3>
            <div class="detail-row">
              <span class="detail-label">Start Date:</span>
              <span class="detail-value">${startDate || 'Not specified'}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">End Date:</span>
              <span class="detail-value">${endDate || 'Not specified'}</span>
            </div>
            <div class="detail-row">
              <span class="detail-label">Budget Allocation:</span>
              <span class="detail-value" style="color: #10b981;">$${budget}</span>
            </div>
            ${description ? `
            <div style="margin-top: 12px; font-size: 13px; color: #94a3b8;">
              <em>"${description}"</em>
            </div>` : ''}
          </div>

          <p style="color: #94a3b8; font-size: 14px;">
            You can now add multi-state destination stops, schedule daily morning/afternoon/evening activities, and track live multi-country expenses.
          </p>

          <div style="text-align: center;">
            <a href="${shareUrl || 'http://localhost:5173'}" class="cta-btn">
              Open Itinerary Workspace →
            </a>
          </div>
        </div>
        <div class="footer">
          <p>GlobeTrotter Travel Planner • Empowering Personalized Travel</p>
          <p>This is an automated confirmation sent to ${toEmail}.</p>
        </div>
      </div>
    </body>
    </html>
    `;

    const info = await mailer.sendMail({
      from: fromAddress,
      to: toEmail,
      subject: `✈️ Your Trip to "${tripName}" Has Been Created! - GlobeTrotter`,
      text: `Hello ${userName},\n\nYour trip "${tripName}" (${startDate} to ${endDate}) has been successfully created on GlobeTrotter with a budget of $${budget}.\n\nAccess your itinerary: ${shareUrl || 'http://localhost:5173'}\n\nHappy travels!\nGlobeTrotter Team`,
      html: htmlContent
    });

    let previewUrl = null;
    if (typeof nodemailer.getTestMessageUrl === 'function') {
      previewUrl = nodemailer.getTestMessageUrl(info);
      if (previewUrl) {
        console.log(`[Mailer] Real-time confirmation email sent! Preview URL: ${previewUrl}`);
      }
    }

    return {
      success: true,
      messageId: info.messageId,
      previewUrl
    };
  } catch (error) {
    console.error('[Mailer] Error sending trip confirmation email:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

module.exports = {
  sendTripCreatedEmail
};
