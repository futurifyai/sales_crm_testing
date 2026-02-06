const db = require("../config/db");
const pdf = require("html-pdf-node");

const quotationViewHTML = require("../helpers/quotationViewHTML");
const { generateQuotationPdfAttachment } = require("../services/quotationPdf.service");
/**
 * CREATE QUOTATION
 */
exports.createQuotation = async (req, res) => {
  try {
    const body = req.body;

    /* ===============================
       1️⃣ Opportunity logic
    =============================== */
    let opportunity_id = body.opportunity_id;

    if (!opportunity_id) {
      // equivalent of create_opportunity($_POST)
      const [oppResult] = await db.query(
        `INSERT INTO opportunity (org_name, email)
         VALUES (?, ?)`,
        [body.org_name, req.user.email]
      );
      opportunity_id = oppResult.insertId;
    }

    /* ===============================
       2️⃣ Number cleanup
    =============================== */
    const clean = (v) =>
      v !== undefined && v !== null
        ? String(v).replace(/,/g, "")
        : "";

    const initial_total = clean(body.initial_total);
    const after_discount = clean(body.after_discount);
    const sub_total = clean(body.sub_total);
    const overallDiscount = clean(body.overallDiscount);
    const discountType = clean(body.discountType);

    /* ===============================
       3️⃣ Array → <br> string
    =============================== */
    const joinBR = (arr) =>
      Array.isArray(arr) ? arr.join("<br>") : "";

    const igst = joinBR(body.igst);
    const cgst = joinBR(body.cgst);
    const sgst = joinBR(body.sgst);
    const terms_condition = joinBR(body.terms_condition);
    const extra_charge = joinBR(body.extra_charge);
    const extra_chargevalue = joinBR(body.extra_chargevalue);

    /* ===============================
       4️⃣ Carrier logic
    =============================== */
    let carrier = body.carrier;
    if (carrier === "other") {
      carrier = body.other_courier_name;
    }

    // req.user comes from JWT
      const userId = req.user.id;

      // Fetch required data
      const [rows] = await db.query(
        `SELECT admin_name, company_name, company_email
        FROM admin_users
        WHERE id = ?`,
        [userId]
      );

      if (!rows.length) {
        return res.status(401).json({
          status: false,
          message: "User not found"
        });
      }
      const { admin_name, company_name, company_email } = rows[0];

    /* ===============================
       5️⃣ Prepare insert data
    =============================== */
    const quotationData = {
      sess_eml: req.user.email,
      session_company: company_name,
      session_comp_email:company_email,

      opportunity_id,
      owner: body.owner,
      org_name: body.org_name,
      org_id: body.org_id_act,
      cont_id: body.cnt_id_act,

      subject: body.subject,
      contact_name: body.contact_name,
      opp_name: body.opp_name,
      quote_stage: body.quote_stage,
      valid_until: body.valid_until,

      courier_docket_no: body.courier_docket_no,
      carrier,
      email: body.email,

      billing_country: body.billing_country,
      billing_state: body.billing_state,
      billing_city: body.billing_city,
      billing_zipcode: body.billing_zipcode,
      billing_address: body.billing_address,

      shipping_country: body.shipping_country,
      shipping_state: body.shipping_state,
      shipping_city: body.shipping_city,
      shipping_zipcode: body.shipping_zipcode,
      shipping_address: body.shipping_address,

      product_name: joinBR(body.product_name),
      quote_item_type: joinBR(body.quote_item_type),
      hsn_sac: joinBR(body.hsn_sac),
      sku: joinBR(body.sku),
      gst: joinBR(body.gst),
      quantity: joinBR(body.quantity),
      unit_price: joinBR(body.unit_price?.map(clean)),
      total: joinBR(body.total?.map(clean)),
      pro_description: joinBR(body.pro_description),

      initial_total,
      discount_type: discountType,
      overall_discount: overallDiscount,
      after_discount,
      type: body.type,

      igst,
      cgst,
      sgst,
      sub_total_with_gst: joinBR(body.sub_total_with_gst),

      extra_charge_label: extra_charge,
      extra_charge_value: extra_chargevalue,
      pro_discount: joinBR(body.discount_price),

      total_igst: clean(body.total_igst),
      total_cgst: clean(body.total_cgst),
      total_sgst: clean(body.total_sgst),

      sub_totalq: sub_total,
      total_percent: body.total_percent,
      terms_condition,
      currentdate: body.quotationDate,
    };

    /* ===============================
       6️⃣ Insert quotation
    =============================== */
    const [result] = await db.query(
      "INSERT INTO quote SET ?",
      quotationData
    );

    const quoteId = result.insertId;

    /* ===============================
       7️⃣ Update Lead + Opportunity
    =============================== */
    await db.query(
      `UPDATE lead SET track_status='quote'
       WHERE opportunity_id=?`,
      [opportunity_id]
    );

    await db.query(
      `UPDATE opportunity SET track_status='quote', stage='Proposal'
       WHERE opportunity_id=?`,
      [opportunity_id]
    );

    /* ===============================
       8️⃣ Success response
    =============================== */
    return res.json({
      status: true,
      id: quoteId,
    });

  } catch (error) {
    console.error("createQuotation error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error",
    });
  }
};


exports.getQuotationById = async (req, res) => {
  try {
     const quoteId = req.params.quoteId; // QUT/2019/151

    // Fetch quotation by ID
    const [rows] = await db.query(
      "SELECT * FROM quote WHERE quote_id = ?",
      [quoteId]
    );

    if (!rows.length) {
      return res.status(404).json({
        status: false,
        message: "Quotation not found",
      });
    }

    return res.json(rows[0]); // return single record
  } catch (error) {
    console.error("getQuotationById error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error",
    });
  }
};



exports.updateQuotation = async (req, res) => {
  try {
        const body = req.body;
       const userId = req.user.id;
       const { id } = req.body;

         /* 🔹 Session data */
    const [rows] = await db.query(
      `SELECT admin_email, company_name, company_email, type
       FROM admin_users
       WHERE id = ?`,
      [userId]
    );

    if (!rows.length) {
      return res.status(401).json({ status: false, message: "Unauthorized" });
    }


    /* ===============================
       1️⃣ Helpers
    =============================== */
    const clean = (v) =>
      v !== undefined && v !== null ? String(v).replace(/,/g, "") : "";

    const joinBR = (arr) =>
      Array.isArray(arr) ? arr.join("<br>") : "";

    /* ===============================
       2️⃣ Clean numbers
    =============================== */
    const initial_total = clean(req.initial_total);
    const after_discount = clean(req.body.after_discount);
    const sub_total = clean(req.body.sub_total);
    const overallDiscount = clean(req.body.overallDiscount);
    const discountType = clean(req.body.discountType);

    /* ===============================
       3️⃣ Optional arrays
    =============================== */
    const terms_condition = joinBR(req.body.terms_condition);
    const igst = joinBR(req.body.igst);
    const cgst = joinBR(req.body.cgst);
    const sgst = joinBR(req.body.sgst);
    const extra_charge = joinBR(body.extra_charge);
    const extra_chargevalue = joinBR(body.extra_chargevalue);

    /* ===============================
       4️⃣ Carrier logic
    =============================== */
    let carrier = req.body.carrier;
    if (carrier === "other") {
      carrier = req.body.other_courier_name;
    }

   /* ===============================
   5.5️⃣ Session data (JWT)
=============================== */
// const session_company = req.user.company_name;
// const session_comp_email = req.user.company_email;

     const {
      admin_email: sess_eml,
      company_name: session_company,
      company_email: session_comp_email,
      type: userType
    } = rows[0];

    /* ===============================
       5️⃣ Update data
    =============================== */
    const updateData = {
      org_name: req.body.org_name,
      org_id: req.body.org_id_act,
      cont_id: req.body.cnt_id_act,
      subject: req.body.subject,
      contact_name: req.body.contact_name,
      opp_name: req.body.opp_name,
      quote_stage: req.body.quote_stage,
      valid_until: req.body.valid_until,
      courier_docket_no: req.body.courier_docket_no,
      carrier,
      email: req.body.email,

      billing_country: req.body.billing_country,
      billing_state: req.body.billing_state,
      billing_city: req.body.billing_city,
      billing_zipcode: req.body.billing_zipcode,
      billing_address: req.body.billing_address,

      shipping_country: req.body.shipping_country,
      shipping_state: req.body.shipping_state,
      shipping_city: req.body.shipping_city,
      shipping_zipcode: req.body.shipping_zipcode,
      shipping_address: req.body.shipping_address,

      product_name: joinBR(req.body.product_name),
      quote_item_type: joinBR(req.body.quote_item_type),
      hsn_sac: joinBR(req.body.hsn_sac),
      sku: joinBR(req.body.sku),
      gst: joinBR(req.body.gst),
      quantity: joinBR(req.body.quantity),
      unit_price: joinBR(req.body.unit_price?.map(clean)),
      total: joinBR(req.body.total?.map(clean)),
      pro_description: joinBR(req.body.pro_description),

      initial_total,
      discount_type: discountType,
      overall_discount: overallDiscount,
      after_discount,
      type: body.type,

      igst,
      cgst,
      sgst,
      sub_total_with_gst: joinBR(req.body.sub_total_with_gst),

      extra_charge_label: extra_charge,
      extra_charge_value: extra_chargevalue,
      pro_discount: joinBR(body.discount_price),

      total_igst: clean(req.body.total_igst),
      total_cgst: clean(req.body.total_cgst),
      total_sgst: clean(req.body.total_sgst),

      sub_totalq: sub_total,
      total_percent: req.body.total_percent,
      terms_condition,
      currentdate: req.body.quotationDate,
    };

    /* ===============================
       6️⃣ Update query
    =============================== */
    await db.query(
      `UPDATE quote 
       SET ? 
       WHERE id = ? 
       AND session_company = ? 
       AND session_comp_email = ?`,
      [
        updateData,
        id,
        session_company, session_comp_email
      ]
    );

    return res.json({
      status: true,
      id: body.id,
    });

  } catch (error) {
    console.error("updateQuotation error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error",
    });
  }
};


exports.deleteQuotation = async (req, res) => {
    try{
       const {id} = req.params;
    
       await db.query(
        "DELETE FROM quote WHERE id = ?",
        [id]
       );
       
    // (Recommended) Secure version – company based delete

    //    await db.query(
    //     "DELETE FROM quote WHERE id = ? AND session_company = ?",
    //     [id, req.user.company_name]
    //     );

       return res.json({
        status: true
       });


    }catch(error){
      console.error("deleteQuotation error:", error);
      return res.status(500).json({
        status: false,
        message: "Server error"
      });
    }
};


exports.deleteBulkQuotation = async (req, res) => {
    try{
      const {checkbox_value} = req.body;

      //Validation
      if (!Array.isArray(checkbox_value) ||  checkbox_value.length === 0) {
         return res.status(400).json({
            status: false,
            message: "No quotation provided"
         });
      }

      //Bulk delete in one query (FAST)
      await db.query(
        "DELETE FROM quote WHERE id IN (?)",
        [checkbox_value]
      );

    return res.json({
      status: true,
      deleted_ids: checkbox_value
    });

    }catch(error){
     console.error("deleteBulkQuotation error:", error);
     return res.status(500).json({
        status: false,
        message: "Server error"
     })
     
    }
};


exports.viewQuotation = async (req, res) => {
  try {
    const { id } = req.params;
    const { download } = req.query;


    if (!id) {
      return res.status(400).json({
        status: false,
        message: "Quotation ID required",
      });
    }

    /* ===============================
       1️⃣ Get HTML from DB / Service
    =============================== */
    const [rows] = await db.query(
      "SELECT * FROM quote WHERE id = ?",
      [id]
    );

    if (!rows.length) {
      return res.status(404).json({
        status: false,
        message: "Quotation not found",
      });
    }

    // 👉 You already have similar logic in CI model
    const htmlContent = await quotationViewHTML(rows[0]); // create this function

    /* ===============================
       2️⃣ Generate PDF
    =============================== */
    const file = { content: htmlContent };

    const options = {
      format: "A4",
      margin: { top: 20, bottom: 20 },
      printBackground: true,
    };

    const pdfBuffer = await pdf.generatePdf(file, options);

    /* ===============================
       3️⃣ Headers (view or download)
    =============================== */
    res.setHeader("Content-Type", "application/pdf");

    if (download === "dn") {
      res.setHeader(
        "Content-Disposition",
        `attachment; filename=QUOTATION_${id}.pdf`
      );
    } else {
      res.setHeader(
        "Content-Disposition",
        `inline; filename=QUOTATION_${id}.pdf`
      );
    }

    return res.send(pdfBuffer);

  } catch (error) {
    console.error("viewQuotation error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error",
    });
  }
};


//  something issue in this api
exports.viewQuotationPage = async (req, res) => {
  try {
    const { id } = req.params;

    /* 1️⃣ Get quotation + org email */
    const [rows] = await db.query(
      `SELECT q.*, o.email AS org_email
       FROM quote q
       LEFT JOIN organization o ON o.org_name = q.org_name
       WHERE q.id = ?`,
      [id]
    );

    if (!rows.length) {
      return res.status(404).send("Quotation not found");
    }

    /* 2️⃣ Bank details */
    const [bankDetails] = await db.query(
      `SELECT * FROM bank_details`
    );

    /* 3️⃣ Admin notification */
    if (req.user.type === "admin") {
      await db.query(
        `UPDATE notification
         SET seen = 1
         WHERE quote_id = ? AND type = 'quotation'`,
        [id]
      );
    }

    /* 4️⃣ Render HTML */
    const html = `
      <html>
        <head>
          <title>Quotation</title>
          <style>
            body { font-family: Arial; }
          </style>
        </head>
        <body>
          <h2>Quotation #${rows[0].id}</h2>
          <p>Company: ${rows[0].org_name}</p>
          <p>Email: ${rows[0].org_email}</p>
          <p>Total: ₹${rows[0].after_discount}</p>

          <h4>Bank Details</h4>
          <pre>${JSON.stringify(bankDetails, null, 2)}</pre>
        </body>
      </html>
    `;

    res.setHeader("Content-Type", "text/html");
    return res.send(html);

  } catch (err) {
    console.error("viewQuotationPage error:", err);
    res.status(500).send("Server error");
  }
};


exports.generatePdfAttachment = async (req, res) => {
  try {
    const { quote_id } = req.params;

    /* Fetch quote */
    const [rows] = await db.query(
      "SELECT * FROM quote WHERE id = ?",
      [quote_id]
    );

    if (!rows.length) {
      return res.status(404).json({
        status: false,
        message: "Quotation not found"
      });
    }

    /* Generate PDF */
    const pdfPath = await generateQuotationPdfAttachment(rows[0]);

    return res.json({
      status: true,
      path: pdfPath
    });

  } catch (err) {
    console.error("generatePdfAttachment error:", err);
    res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


exports.sendEmail = async (req, res) => {
  try {
    const {
      orgName,
      orgEmail,
      ccEmail,
      subEmail,
      descriptionTxt,
      invoiceurl,
      quote_id
    } = req.body;

    if (!quote_id) {
      return res.status(400).json({
        status: false,
        message: "quote_id is required"
      });
    }

    // 1️⃣ Generate PDF
    const pdfPath = await generateQuotationPDF(quote_id);

    // 2️⃣ Send email
    await sendMail({
      to: orgEmail,
      cc: ccEmail,
      subject: subEmail,
      html: `
        <h3>Hi ${orgName}</h3>
        <p>${descriptionTxt}</p>
        <a href="${invoiceurl}" target="_blank">View Quotation</a>
      `,
      attachments: [
        {
          filename: `QUOTATION_${quote_id}.pdf`,
          path: pdfPath
        }
      ]
    });

    return res.json({
      status: true,
      message: "Email sent successfully"
    });

  } catch (err) {
    console.error("sendEmail error:", err);
    return res.status(500).json({
      status: false,
      message: "Email sending failed"
    });
  }
};
