const nodemailer = require('nodemailer');

// Create transporter (lazy — only when first email is sent)
let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  // If no SMTP config, use a no-op in development
  if (!process.env.SMTP_USER) {
    console.log('📧 Email: No SMTP config found. Emails will be logged to console only.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
};

// ── Base HTML template ────────────────────────────────────
const baseTemplate = (content) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>FindIt</title>
</head>
<body style="margin:0;padding:0;background:#f5f4f2;font-family:'Outfit',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f4f2;padding:40px 20px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#1a1714;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,0.08);">
        <!-- Header -->
        <tr>
          <td style="padding:28px 32px;border-bottom:1px solid rgba(255,255,255,0.07);">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  <table cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="background:#ff8012;border-radius:10px;padding:8px 10px;margin-right:10px;">
                        <span style="color:white;font-size:16px;">🔍</span>
                      </td>
                      <td style="padding-left:10px;">
                        <span style="color:#f5f0eb;font-size:20px;font-weight:700;letter-spacing:-0.5px;">Find<span style="color:#ff8012;">It</span></span>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:32px;">
            ${content}
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="padding:20px 32px;border-top:1px solid rgba(255,255,255,0.07);text-align:center;">
            <p style="color:#7a7068;font-size:12px;margin:0;">
              © ${new Date().getFullYear()} FindIt · Lost & Found Platform<br/>
              <a href="${process.env.CLIENT_URL}" style="color:#ff8012;text-decoration:none;">Visit FindIt</a>
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
`;

const heading = (text) => `<h1 style="color:#f5f0eb;font-size:22px;font-weight:700;margin:0 0 8px 0;">${text}</h1>`;
const subtext = (text) => `<p style="color:#b5ada5;font-size:14px;line-height:1.6;margin:0 0 20px 0;">${text}</p>`;
const ctaBtn = (url, label) => `
  <table cellpadding="0" cellspacing="0" style="margin:24px 0;">
    <tr>
      <td style="background:#ff8012;border-radius:10px;">
        <a href="${url}" style="display:inline-block;padding:12px 28px;color:white;font-size:14px;font-weight:600;text-decoration:none;border-radius:10px;">
          ${label}
        </a>
      </td>
    </tr>
  </table>
`;
const infoBox = (label, value) => `
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#222;border-radius:10px;margin:8px 0;">
    <tr>
      <td style="padding:12px 16px;">
        <span style="color:#7a7068;font-size:11px;text-transform:uppercase;letter-spacing:1px;">${label}</span><br/>
        <span style="color:#f5f0eb;font-size:14px;font-weight:500;">${value}</span>
      </td>
    </tr>
  </table>
`;

// ── Send helper ───────────────────────────────────────────
const sendEmail = async ({ to, subject, html }) => {
  const t = getTransporter();

  if (!t) {
    // Dev fallback — log to console
    console.log('\n📧 ─── EMAIL (no SMTP configured) ───');
    console.log(`To:      ${to}`);
    console.log(`Subject: ${subject}`);
    console.log('─────────────────────────────────────\n');
    return;
  }

  try {
    await t.sendMail({
      from: process.env.FROM_EMAIL || 'FindIt <noreply@findit.com>',
      to,
      subject,
      html,
    });
    console.log(`📧 Email sent to ${to}: ${subject}`);
  } catch (err) {
    console.error('📧 Email send failed:', err.message);
    // Don't throw — email failure should never crash the app
  }
};

// ── Email Templates ───────────────────────────────────────
const emailService = {

  // New claim submitted — notify item owner
  claimSubmitted: async ({ ownerEmail, ownerName, claimerName, itemTitle, itemId }) => {
    await sendEmail({
      to: ownerEmail,
      subject: `📋 New claim on your item: ${itemTitle}`,
      html: baseTemplate(`
        ${heading('Someone claimed your item!')}
        ${subtext(`Hi ${ownerName}, <strong style="color:#f5f0eb;">${claimerName}</strong> has submitted a claim for your item. Review it and approve or reject.`)}
        ${infoBox('Item', itemTitle)}
        ${ctaBtn(`${process.env.CLIENT_URL}/items/${itemId}`, 'Review Claim →')}
        ${subtext('You can approve or reject the claim from the item detail page.')}
      `),
    });
  },

  // Claim approved — notify claimer
  claimApproved: async ({ claimerEmail, claimerName, itemTitle, itemId, ownerName }) => {
    await sendEmail({
      to: claimerEmail,
      subject: `✅ Your claim was approved: ${itemTitle}`,
      html: baseTemplate(`
        ${heading('Your claim was approved! 🎉')}
        ${subtext(`Great news, ${claimerName}! <strong style="color:#f5f0eb;">${ownerName}</strong> approved your claim. Please get in touch to arrange the return.`)}
        ${infoBox('Item', itemTitle)}
        ${ctaBtn(`${process.env.CLIENT_URL}/items/${itemId}`, 'View Item & Contact Owner →')}
      `),
    });
  },

  // Claim rejected — notify claimer
  claimRejected: async ({ claimerEmail, claimerName, itemTitle }) => {
    await sendEmail({
      to: claimerEmail,
      subject: `❌ Claim update: ${itemTitle}`,
      html: baseTemplate(`
        ${heading('Your claim was not approved')}
        ${subtext(`Hi ${claimerName}, unfortunately your claim for <strong style="color:#f5f0eb;">${itemTitle}</strong> was not approved this time. You can browse other items or report your own.`)}
        ${ctaBtn(`${process.env.CLIENT_URL}/items`, 'Browse Items →')}
      `),
    });
  },

  // New message received
  newMessage: async ({ recipientEmail, recipientName, senderName, preview, chatUrl }) => {
    await sendEmail({
      to: recipientEmail,
      subject: `💬 New message from ${senderName}`,
      html: baseTemplate(`
        ${heading(`Message from ${senderName}`)}
        ${subtext(`Hi ${recipientName}, you have a new message on FindIt.`)}
        ${infoBox('Message preview', `"${preview.slice(0, 100)}${preview.length > 100 ? '…' : ''}"`)}
        ${ctaBtn(chatUrl, 'Reply Now →')}
      `),
    });
  },

  // Welcome email after registration
  welcome: async ({ email, name }) => {
    await sendEmail({
      to: email,
      subject: '👋 Welcome to FindIt!',
      html: baseTemplate(`
        ${heading(`Welcome to FindIt, ${name}!`)}
        ${subtext('You\'re now part of a community helping people recover lost belongings. Here\'s how to get started:')}
        <table width="100%" cellpadding="0" cellspacing="0">
          ${['Report a lost or found item with photos and location', 'Browse community reports to find matches', 'Message item owners directly and submit claims'].map((step, i) => `
            <tr>
              <td style="padding:8px 0;vertical-align:top;">
                <table cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="background:#ff8012;border-radius:50%;width:24px;height:24px;text-align:center;vertical-align:middle;color:white;font-size:12px;font-weight:700;">${i + 1}</td>
                    <td style="padding-left:12px;color:#b5ada5;font-size:14px;">${step}</td>
                  </tr>
                </table>
              </td>
            </tr>
          `).join('')}
        </table>
        ${ctaBtn(`${process.env.CLIENT_URL}/report`, 'Report Your First Item →')}
      `),
    });
  },

  // Item auto-archived notification
  itemExpired: async ({ email, name, itemTitle, itemId }) => {
    await sendEmail({
      to: email,
      subject: `📦 Item archived: ${itemTitle}`,
      html: baseTemplate(`
        ${heading('Your item has been archived')}
        ${subtext(`Hi ${name}, your item <strong style="color:#f5f0eb;">${itemTitle}</strong> has been automatically archived after 60 days with no activity. You can reopen it anytime.`)}
        ${ctaBtn(`${process.env.CLIENT_URL}/items/${itemId}`, 'View & Reopen Item →')}
      `),
    });
  },
};

module.exports = emailService;
