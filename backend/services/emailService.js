const nodemailer = require('nodemailer');

// Create test transporter as a fallback
const createTransporter = async () => {
  // Try using .env configurations
  if (process.env.SMTP_USER && process.env.SMTP_USER !== 'mock_transitops_user') {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  // Fallback: Generate Ethereal test SMTP account automatically
  try {
    const testAccount = await nodemailer.createTestAccount();
    console.log(`Email Service: Using Ethereal Mail test credentials (User: ${testAccount.user})`);
    return nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
  } catch (err) {
    console.warn(`Email Service: Failed to create test mail account. Switching to Local Console Logger fallback.`);
    return null;
  }
};

const sendEmail = async (options) => {
  const transporter = await createTransporter();

  const mailOptions = {
    from: process.env.EMAIL_FROM || 'alerts@transitops.com',
    to: options.email,
    subject: options.subject,
    html: options.htmlMessage || `<p>${options.message}</p>`
  };

  if (transporter) {
    try {
      const info = await transporter.sendMail(mailOptions);
      console.log(`Email sent successfully: ${info.messageId}`);
      // If using Ethereal, log the preview URL
      const previewUrl = nodemailer.getTestMessageUrl(info);
      if (previewUrl) {
        console.log(`Preview Email URL: ${previewUrl}`);
      }
      return info;
    } catch (err) {
      console.error(`Email delivery failed: ${err.message}`);
      logEmailToConsole(mailOptions);
    }
  } else {
    logEmailToConsole(mailOptions);
  }
};

const logEmailToConsole = (options) => {
  console.log(`========================================`);
  console.log(`[SIMULATED EMAIL LOG]`);
  console.log(`From: ${options.from}`);
  console.log(`To: ${options.to}`);
  console.log(`Subject: ${options.subject}`);
  console.log(`Body:`);
  console.log(options.html.replace(/<[^>]*>/g, ' ')); // Strips basic HTML for console reading
  console.log(`========================================`);
};

module.exports = { sendEmail };
