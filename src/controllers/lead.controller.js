const db = require("../config/db");

// exports.getAllLeads = async (req, res) => {
//   try {
//     const [rows] = await db.query(
//       "SELECT * FROM lead WHERE delete_status = 1"
//     );
//     res.json(rows);
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// };




exports.createLead = async (req, res) => {
  try {
    // 🔹 1. Validation (basic example)
    const requiredFields = [
      "name",
      "org_name",
      "email",
      "mobile",
      "assigned_to",
      "billing_country",
      "billing_state",
      "billing_city",
      "billing_zipcode",
      "billing_address"
    ];

    for (const field of requiredFields) {
      if (!req.body[field]) {
        return res.status(400).json({
          status: false,
          message: `${field} is required`
        });
      }
    }

    // 🔹 2. Assigned status
    const assigned_status =
      req.body.assigned_to !== req.user.email ? "1" : "0";

    // 🔹 3. Remove commas from numbers
    const cleanNumber = (val) =>
      val ? val.toString().replace(/,/g, "") : "0";

    const initial_total = cleanNumber(req.body.initial_total);
    const discount = cleanNumber(req.body.discount);
    const sub_total = cleanNumber(req.body.sub_total);

    // 🔹 4. Product fields (array → <br>)
    const product_name = req.body.product_name?.join("<br>") || "";
    const quantity = req.body.quantity?.join("<br>") || "";
    const unit_price = req.body.unit_price?.map(cleanNumber).join("<br>") || "";
    const total = req.body.total?.map(cleanNumber).join("<br>") || "";
    const pro_description = req.body.pro_description?.join("<br>") || "";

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


    // 🔹 5. Lead data
    const data = {
      sess_eml: req.user.email,
      session_company: company_name,
      session_comp_email: company_email,
      
     
      name: req.body.name,
      org_name: req.body.org_name,
      lead_owner: req.body.lead_owner,
      email: req.body.email,
      office_phone: req.body.office_phone,
      mobile: req.body.mobile,
      lead_source: req.body.lead_source,
      lead_status: req.body.lead_status,
      industry: req.body.industry,
      employees: req.body.employees,
      annual_revenue: req.body.annual_revenue,
      rating: req.body.rating,
      website: req.body.website,
      secondary_email: req.body.secondary_email,

      assigned_to: req.body.assigned_to,
      assigned_to_name: req.body.assigned_to_name,

      org_id: req.body.org_id_act,
      cont_id: req.body.cnt_id_act,
      contact_name: req.body.contact_name,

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

      product_name,
      quantity,
      unit_price,
      total,
      pro_description,

      initial_total,
      discount,
      sub_total,
      total_percent: "100.00",

      assigned_status,
      track_status: "lead",
      currentdate: new Date()
    };

    // 🔹 6. Insert into DB
    const [result] = await db.query(
      "INSERT INTO lead SET ?",
      data
    );

    const lead_id = result.insertId;

    // 🔹 7. Response
    return res.json({
      status: true,
      lead_id
    });

  } catch (error) {
    console.error("Create Lead Error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


exports.getById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        status: false,
        message: "Lead ID is required"
      });
    }

    const [rows] = await db.query(
      `
      SELECT *
      FROM lead
      WHERE id = ?
      AND IFNULL(delete_status, 1) = 1
      `,
      [id]
    );

    if (!rows.length) {
      return res.json({
        status: false,
        message: "Lead not found"
      });
    }

    return res.json({
      status: true,
      data: rows[0]
    });

  } catch (error) {
    console.error("getById error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


exports.updateLead = async (req, res) => {
  try {
    const body = req.body;

    // 🔴 BASIC VALIDATION (same idea as check_validation)
    if (!body.id || !body.name || !body.org_name || !body.mobile) {
      return res.status(400).json({
        status: false,
        message: "Required fields missing"
      });
    }

    // 🔁 assigned_status logic
    const assigned_status =
      body.assigned_to !== req.user.email ? "1" : "0";

    // 🔢 remove commas from numbers
    const initial_total = (body.initial_total || "0").replace(/,/g, "");
    const discount = (body.discount || "0").replace(/,/g, "");
    const sub_total = (body.sub_total || "0").replace(/,/g, "");

    const unit_price = (body.unit_price || []).map(v =>
      v.replace(/,/g, "")
    );
    const total = (body.total || []).map(v =>
      v.replace(/,/g, "")
    );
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

    const {
      admin_email: sess_eml,
      company_name: session_company,
      company_email: session_comp_email,
      type: userType
    } = rows[0];

    // 📦 DATA OBJECT (same fields as CI)
    const data = {
      name: body.name,
      org_name: body.org_name,
      email: body.email || null,
      office_phone: body.office_phone || null,
      mobile: body.mobile,
      lead_source: body.lead_source || null,
      lead_status: body.lead_status || null,
      industry: body.industry || null,
      employees: body.employees || null,
      org_id: body.org_id_act || null,
      cont_id: body.cnt_id_act || null,
      annual_revenue: body.annual_revenue || null,
      rating: body.rating || null,
      website: body.website || null,
      secondary_email: body.secondary_email || null,
      assigned_to: body.assigned_to,
      assigned_to_name: body.assigned_to_name,
      contact_name: body.contact_name,
      billing_country: body.billing_country,
      billing_state: body.billing_state,
      shipping_country: body.shipping_country,
      shipping_state: body.shipping_state,
      billing_city: body.billing_city,
      billing_zipcode: body.billing_zipcode,
      shipping_city: body.shipping_city,
      shipping_zipcode: body.shipping_zipcode,
      billing_address: body.billing_address,
      shipping_address: body.shipping_address,

      product_name: (body.product_name || []).join("<br>"),
      quantity: (body.quantity || []).join("<br>"),
      unit_price: unit_price.join("<br>"),
      total: total.join("<br>"),
      pro_description: (body.pro_description || []).join("<br>"),

      initial_total,
      discount,
      sub_total,
      total_percent: "100.00",
      assigned_status
    };

    // 🧠 UPDATE QUERY (same where condition as CI)
    const [result] = await db.query(
      `
      UPDATE lead
      SET ?
      WHERE id = ?
      AND session_company = ?
      AND session_comp_email = ?
      `,
     [data, id, session_company, session_comp_email]
    );
    console.log("UPDATE WHERE VALUES:");
    console.log("id:", id);
    console.log("session_company (JWT):", session_company);
    console.log("session_comp_email (JWT):", session_comp_email);

    return res.json({
      status: result.affectedRows > 0
    });

  } catch (err) {
    console.error("Update Lead Error:", err);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


exports.deleteLead = async (req, res) => {
  try{
    const {id} = req.params;

    if (!id) {
       return res.status(400).json({
        status: false,
        message: "Lead id is required"
       });
    } 

    const [result] = await db.query(
      `
      DELETE FROM lead 
      WHERE id = ?
      AND session_company = ?
      AND session_comp_email = ?

      `,
      [
        id, 
        req.user.company_name, //must exist in JWT
        req.user.email
      ]
    );

    return res.json({
      status: true
    });

  }catch(err){
    console.error("Delete Lead Error:", err);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


exports.deleteBulkLeads = async (req, res) => {
  try {
    const { checkbox_value } = req.body;

    if (!Array.isArray(checkbox_value) || checkbox_value.length === 0) {
      return res.status(400).json({
        status: false,
        message: "No lead ids provided"
      });
    }

    await db.query(
      `
      UPDATE lead
      SET delete_status = 0
      WHERE id IN (?)
      `,
      [checkbox_value]
    );

    return res.json({ status: true });

  } catch (err) {
    console.error("Bulk Delete Lead Error:", err);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


exports.getAssignedLeadsSummary = async (req, res) => {
  try {
    // 🔐 Auth check (session → JWT)
    if (!req.user || !req.user.email) {
      return res.status(401).json({
        status: false,
        message: "Unauthorized"
      });
    }

    // 🔒 Module permission check
    if (req.user.modules?.includes("Lead Generation") !== true) {
      return res.status(403).json({
        status: false,
        message: "Access denied"
      });
    }

    // 👤 User info
    const user = {
      name: req.user.name,
      email: req.user.email
    };

    const leadStatus = [
      "Pre-Qualified",
      "Contacted",
      "Junk Lead",
      "Lost Lead",
      "Not Contacted",
      "Contact in Future",
      "In Progress"
    ];

    const price = {};

    // 🔁 SAME AS CI LOOP
    for (const status of leadStatus) {
      const key = status.replace(/[\s-]/g, "");

      const [rows] = await db.query(
        `
        SELECT IFNULL(SUM(sub_total), 0) AS total
        FROM lead
        WHERE lead_status = ?
        AND assigned_status = 1
        AND delete_status = 1
        AND session_company = ?
        `,
        [status, req.user.company_name]
      );

      price[key] = rows[0].total;
    }

    return res.json({
      status: true,
      user,
      price
    });

  } catch (err) {
    console.error("Assigned Lead Summary Error:", err);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


exports.ajaxListAssigned = async (req, res) => {
  try {
    // 🔹 DataTables params
    const draw = parseInt(req.body.draw || 1);
    const start = parseInt(req.body.start || 0);
    const length = parseInt(req.body.length || 10);
    const search = req.body["search[value]"] || "";

    // 🔐 user from JWT
    const { email, company_name } = req.user;

    // 🔎 WHERE condition
    let where = `
      WHERE delete_status = 1
      AND assigned_to = ?
      AND session_company = ?
    `;
    const params = [email, company_name];

    if (search) {
      where += ` AND (name LIKE ? OR org_name LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    // 📊 MAIN DATA QUERY
    const [rows] = await db.query(
      `
      SELECT
        id,
        name,
        org_name,
        email,
        lead_status,
        assigned_to_name AS lead_owner
      FROM lead
      ${where}
      LIMIT ?, ?
      `,
      [...params, start, length]
    );

    // 📈 TOTAL COUNT
    const [[total]] = await db.query(
      `
      SELECT COUNT(*) AS cnt
      FROM lead
      WHERE delete_status = 1
      AND assigned_to = ?
      AND session_company = ?
      `,
      [email, company_name]
    );

    // 🔁 FILTERED COUNT
    const [[filtered]] = await db.query(
      `
      SELECT COUNT(*) AS cnt
      FROM lead
      ${where}
      `,
      params
    );

    // 🎯 FORMAT FOR DATATABLES
    const data = rows.map(row => ([
      `<input type="checkbox" value="${row.id}">`,
      row.org_name,
      row.name,
      row.email,
      row.lead_owner,
      row.lead_status,
      `<a href="/add-lead/${row.id}">Edit</a>`
    ]));

    return res.json({
      draw,
      recordsTotal: total.cnt,
      recordsFiltered: filtered.cnt,
      data
    });

  } catch (err) {
    console.error("ajaxListAssigned error:", err);
    res.status(500).json({ status: false, message: "Server error" });
  }
};
