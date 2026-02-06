const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS
  }
});

async function sendActivationEmail(email, otp) {
  const html = `
    <html>
      <body style="font-family: Arial;">
        <h2>Team365</h2>
        <p><b>Your OTP Code:</b> ${otp}</p>
        <p>Enter this code to activate your account.</p>
        <br/>
        <p>Regards,<br/>Team365</p>
      </body>
    </html>
  `;

  await transporter.sendMail({
    from: `"Team365" <${process.env.MAIL_USER}>`,
    to: email,
    subject: `OTP - ${otp} from Team365`,
    html
  });
}
