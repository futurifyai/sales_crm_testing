const db = require("../config/db");
const bcrypt = require("bcryptjs");
 const jwt = require('jsonwebtoken');
// const { sendOTPEmail } = require('../utils/email'); 
// const { sendWelcomeEmail } = require('../utils/email'); 
 const moment = require('moment');
const { sendActivationSMS } = require("../utils/sendSms");
const {sendActivationEmail} = require("../utils/sendEmail");

// helper:generate 6 digit OTP

const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000);
};


exports.register = async (req, res) => {
  try {
    const {
      first_name,
      last_name,
      admin_email,
      admin_mobile,
      admin_password,
      sub_domain
    } = req.body;

    // ✅ Validation
    if (
      !first_name ||
      !last_name ||
      !admin_email ||
      !admin_mobile ||
      !admin_password
    ) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (admin_password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters"
      });
    }

    // 🔍 Check existing user
    const [existingUser] = await db.query(
      "SELECT id FROM admin_users WHERE admin_email = ?",
      [admin_email]
    );

    if (existingUser.length > 0) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    // 🔐 Hash password
    const hashedPassword = await bcrypt.hash(admin_password, 10);

    const admin_name = `${first_name} ${last_name}`;
    const activation_code = generateOTP();

    // 💾 Insert user
    const [result] = await db.query(
      `INSERT INTO admin_users
      (admin_name, admin_email, admin_mobile, admin_password, company_email, type, product_type, active, activation_code, sub_domain)
      VALUES (?, ?, ?, ?, ?, 'admin', 'CRM', 0, ?, ?)`,
      [
        admin_name,
        admin_email,
        admin_mobile,
        hashedPassword,
        admin_email,
        activation_code,
        sub_domain
      ]
    );

    // 📩 SEND OTP SMS (REAL API)
    await sendActivationSMS(admin_mobile, activation_code);
    
      // 📧 Send OTP Email
    await sendActivationEmail(admin_email, activation_code);

    return res.status(201).json({
      message: "Registration successful. OTP sent to mobile.",
      user_id: result.insertId
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: error.message || "Server Error"
    });
  }
};


exports.activateAccount = async (req, res) => {
  try {
    const { id } = req.params;
    const { activation_code, mo_activation_code } = req.body;

    if (!activation_code || !mo_activation_code) {
      return res.status(400).json({
        message: "Both Email OTP and Mobile OTP are required"
      });
    }

    /* =========================
       GET USER
    ========================= */
    const [rows] = await db.execute(
      "SELECT * FROM admin_users WHERE id = ?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    const user = rows[0];
    console.log(user)
    /* =========================
       VERIFY OTPs (DIFFERENT)
    ========================= */
    if (
       user.activation_code !== activation_code ||
       user.mo_activation_code !== mo_activation_code
    ) {
      return res.status(400).json({
        message: "Invalid OTP Code"
      });
    }

    /* =========================
       ACTIVATE ACCOUNT
    ========================= */
    await db.execute(
      `UPDATE admin_users
      SET active = 1,
          status = 1,
          activation_date = NOW(),
          activation_code = NULL,
          mo_activation_code = NULL
      WHERE id = ?`,
      [id]
    );


    /* =========================
       SEND WELCOME EMAIL (USER)
    ========================= */
    // const userMailHtml = `
    //   <h2>Welcome, ${user.admin_name}!</h2>
    //   <p>Your team365 account has been successfully activated.</p>
    //   <p><strong>Login:</strong> https://team365.io/login</p>
    //   <p>Trial Start Date: ${user.created_date}</p>
    //   <p>Trial End Date: ${user.trial_end_date}</p>
    //   <br/>
    //   <p>Thanks,<br/>Team365</p>
    // `;

    // await sendEmail(
    //   user.admin_email,
    //   "Your team365 account has been activated",
    //   userMailHtml
    // );

    /* =========================
       SEND ADMIN NOTIFICATION
    ========================= */
    // const adminMailHtml = `
    //   <h3>New Account Activated</h3>
    //   <p><strong>Name:</strong> ${user.admin_name}</p>
    //   <p><strong>Email:</strong> ${user.admin_email}</p>
    //   <p><strong>Mobile:</strong> ${user.admin_mobile}</p>
    //   <p>
    //     <a href="https://allegient.team365.io/superadmin/">
    //       Login to Admin Panel
    //     </a>
    //   </p>
    // `;

    // await sendEmail(
    //   "sales@team365.io",
    //   "A new user activated on CRM - team365",
    //   adminMailHtml
    // );

    /* =========================
       RESPONSE
    ========================= */
    return res.status(200).json({
      message: "Account Activated Successfully"
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Server Error"
    });
  }
};




exports.auth = async (req, res) => {
  try {
    const { email, password, nocaptcha, log_in } = req.body;

    if (!log_in) {
      return res.status(400).json({ message: "Login data missing" });
    }

    // Hardcoded subdomain from PHP logic
    const subdomain_name = 'cst';

    // Fetch admin user
    const [admins] = await db.query(
      "SELECT * FROM admin_users WHERE admin_email = ? AND sub_domain = ?",
      [email, subdomain_name]
    );

    // Fetch standard user
    const [standards] = await db.query(
      "SELECT * FROM standard_users WHERE standard_email = ? AND sub_domain = ?",
      [email, subdomain_name]
    );

    // Helper function to validate MD5 password
    const isValidPassword = (hashedPassword, inputPassword) => {
      // PHP used md5(password), we can keep legacy check
      const md5 = require('md5');
      return hashedPassword === md5(inputPassword);
    };

    // ---------------- ADMIN LOGIN ----------------
    if (admins.length > 0) {
      const user = admins[0];

      if (!isValidPassword(user.admin_password, password)) {
        return res.status(400).json({ message: "Username or Password is Wrong" });
      }

      // Check trial / license expiry
      const today = moment().format('YYYY-MM-DD');
      if (user.account_type === 'Trial' && today > user.trial_end_date) {
        return res.status(403).json({ message: "Your team365 trial expired" });
      }

      if (user.account_type === 'Paid' && today > user.license_expiration_date) {
        return res.status(403).json({ message: "Your team365 License expired" });
      }

      // Check OTP
      const cookieOTP = req.cookies?.otpcode || null;
      if (user.mo_activation_code && user.mo_activation_code !== cookieOTP) {
        // Clear session equivalent (no JWT yet)
        return res.status(401).json({ message: "OTP verification required", otp_required: true });
      }

      // Generate JWT
      const payload = {
        id: user.id,
        email: user.admin_email,
        type: user.type,
        sub_domain: user.sub_domain,
      };
      const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '14d' });

      // Update login count
      await db.query(
        "UPDATE admin_users SET login_count = login_count + 1 WHERE id = ?",
        [user.id]
      );

      // Return user data + JWT
      return res.status(200).json({
        message: "Login successful",
        token,
        user: {
          id: user.id,
          name: user.admin_name,
          email: user.admin_email,
          mobile: user.admin_mobile,
          type: user.type,
          company_name: user.company_name,
          trial_end_date: user.trial_end_date,
          license_expiration_date: user.license_expiration_date,
        },
      });
    }

    // ---------------- STANDARD USER LOGIN ----------------
    if (standards.length > 0) {
      const user = standards[0];

      if (!isValidPassword(user.standard_password, password)) {
        return res.status(400).json({ message: "Username or Password is Wrong" });
      }

      if (user.status === 0) {
        return res.status(403).json({ message: "Your account has been disabled, please contact your admin/administrator" });
      }

      // Check OTP
      const cookieOTP = req.cookies?.otpcode || null;
      if (user.mo_activation_code && user.mo_activation_code !== cookieOTP) {
        return res.status(401).json({ message: "OTP verification required", otp_required: true });
      }

      // JWT
      const payload = {
        id: user.id,
        email: user.standard_email,
        type: user.type,
        sub_domain: user.sub_domain,
      };
      const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '14d' });

      // Update login count
      await db.query(
        "UPDATE standard_users SET login_count = login_count + 1 WHERE id = ?",
        [user.id]
      );

      return res.status(200).json({
        message: "Login successful",
        token,
        user: {
          id: user.id,
          name: user.standard_name,
          email: user.standard_email,
          mobile: user.standard_mobile,
          type: user.type,
          company_name: user.company_name,
        },
      });
    }

    // ---------------- NO USER FOUND ----------------
    return res.status(400).json({ message: "Username or Password is Wrong" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};
