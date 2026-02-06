const db = require("../config/db");
const moment = require("moment");
const fs = require("fs");
const csv = require("csv-parser");



exports.createCustomer = async (req, res) => {
  try {
    const userId = req.user.id;

    /* ---------------------------------
       1. Get session data (CI session)
    --------------------------------- */
const [rows] = await db.query(
  `SELECT admin_email, admin_name AS name, company_name, company_email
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
      name: session_user_name
    } = rows[0];

    /* ---------------------------------
       2. Extract request body
    --------------------------------- */
    const {
      org_name,
      cust_types,
      website,
      assigned_to,
      sla_name,
      billing_country,
      billing_state,
      shipping_country,
      shipping_state,
      billing_city,
      billing_zipcode,
      shipping_city,
      shipping_zipcode,
      billing_address,
      shipping_address,
      description,
      ownership,
      primary_contact,
      email,
      mobile,
      office_phone,
      employees,
      industry,
      annual_revenue,
      type,
      region,
      sic_code,
      gstin,
      panno,
      contact_name_batch,
      email_batch,
      phone_batch,
      mobile_batch
    } = req.body;

    const currentdate = new Date();

    /* ---------------------------------
       3. Check organization duplicate
    --------------------------------- */
    const [orgCheck] = await db.query(
      `SELECT id FROM organization
       WHERE org_name = ?
         AND email = ?
         AND session_company = ?
         AND session_comp_email = ?`,
      [org_name, email, session_company, session_comp_email]
    );

    if (orgCheck.length > 0) {
      return res.json({ status: "Data exist" });
    }

    /* ---------------------------------
       4. Create organization
    --------------------------------- */
    const orgData = {
      sess_eml,
      session_company,
      session_comp_email,
      org_name,
      customer_type: cust_types,
      ownership,
      primary_contact,
      email,
      website,
      office_phone,
      mobile,
      employees,
      industry,
      assigned_to,
      annual_revenue,
      type,
      region,
      sic_code,
      sla_name,
      gstin,
      panno,
      billing_country,
      billing_state,
      shipping_country,
      shipping_state,
      billing_city,
      billing_zipcode,
      shipping_city,
      shipping_zipcode,
      billing_address,
      shipping_address,
      description,
      currentdate
    };

    const [orgResult] = await db.query(
      `INSERT INTO organization SET ?`,
      orgData
    );

    const org_id = orgResult.insertId;

    /* ---------------------------------
       5. Create primary contact
    --------------------------------- */
    const primaryContact = {
      sess_eml,
      session_company,
      session_comp_email,
      contact_owner: ownership,
      name: primary_contact,
      org_id,
      org_name,
      email,
      website,
      office_phone,
      mobile,
      assigned_to,
      sla_name,
      contact_type: cust_types,
      billing_country,
      billing_state,
      shipping_country,
      shipping_state,
      billing_city,
      billing_zipcode,
      shipping_city,
      shipping_zipcode,
      billing_address,
      shipping_address,
      description,
      currentdate
    };

    await db.query(`INSERT INTO contact SET ?`, primaryContact);

    /* ---------------------------------
       6. Batch contacts (optional)
    --------------------------------- */
    if (Array.isArray(contact_name_batch)) {
      for (let i = 0; i < contact_name_batch.length; i++) {
        await db.query(
          `INSERT INTO contact SET ?`,
          {
            sess_eml,
            session_company,
            session_comp_email,
            name: contact_name_batch[i],
            org_id,
            org_name,
            email: email_batch?.[i],
            website,
            office_phone: phone_batch?.[i],
            mobile: mobile_batch?.[i],
            assigned_to,
            sla_name,
            contact_type: "Customer",
            billing_country,
            billing_state,
            shipping_country,
            shipping_state,
            billing_city,
            billing_zipcode,
            shipping_city,
            shipping_zipcode,
            billing_address,
            shipping_address,
            description,
            currentdate
          }
        );
      }
    }

    /* ---------------------------------
       7. Workflow / Email logic
    --------------------------------- */
    // ⚠ Keep same helpers you already have
    // check_workflow_status(...)
    // sendMailWithTemp(...)

    // Example:
    // if (cust_types === "Customer") {
    //   sendEmailToCust(primary_contact, org_name, email);
    // }

  return res.json({
    status: true,
    org_id,
    message: "Created successfully"
  });

  } catch (error) {
    console.error("Create Customer Error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};

exports.saveCustomer = async (req, res) => {
  // If this runs → validation already passed
  return res.json({
    st: 200,
    msg: "Customer saved successfully"
  });
};


exports.getById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(
      `SELECT * FROM organization WHERE id = ?`,
      [id]
    );

    if (!rows.length) {
      return res.status(404).json({
        status: false,
        message: "Organization not found"
      });
    }

    return res.json({
      status: true,
      data: rows[0]
    });

  } catch (error) {
    console.error("Get Organization By ID Error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


exports.updateOrganization = async (req, res) => {
  try {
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

    /* 🔹 Build update data */
    const data = {
      org_name: req.body.org_name,
      customer_type: req.body.cust_types,
      primary_contact: req.body.primary_contact,
      email: req.body.email,
      website: req.body.website,
      office_phone: req.body.office_phone,
      mobile: req.body.mobile,
      employees: req.body.employees,
      industry: req.body.industry,
      assigned_to: req.body.assigned_to,
      annual_revenue: req.body.annual_revenue,
      type: req.body.type,
      region: req.body.region,
      sic_code: req.body.sic_code,
      sla_name: req.body.sla_name,
      gstin: req.body.gstin,
      panno: req.body.panno,
      billing_country: req.body.billing_country,
      billing_state: req.body.billing_state,
      shipping_country: req.body.shipping_country,
      shipping_state: req.body.shipping_state,
      billing_city: req.body.billing_city,
      billing_zipcode: req.body.billing_zipcode,
      shipping_city: req.body.shipping_city,
      shipping_zipcode: req.body.shipping_zipcode,
      billing_address: req.body.billing_address,
      shipping_address: req.body.shipping_address,
      description: req.body.description
    };

    /* 🔹 Only admin can update ownership */
    if (userType === "admin") {
      data.ownership = req.body.ownership;
    }

    /* 🔹 Update query */
    const [result] = await db.query(
      `UPDATE organization
       SET ?
       WHERE id = ?
         AND session_company = ?
         AND session_comp_email = ?`,
      [data, id, session_company, session_comp_email]
    );

    if (result.affectedRows === 0) {
      return res.json({
        status: false,
        message: "No record updated"
      });
    }

    return res.json({
      status: true,
      message: "Organization updated successfully"
    });

  } catch (error) {
    console.error("Update Organization Error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


// Controller: org.Controller.js
exports.deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    // Delete organization by ID
    const [result] = await db.query(
      `DELETE FROM organization WHERE id = ?`,
      [id]
    );

    // Optionally, you can also delete related contacts
    await db.query(
      `DELETE FROM contact WHERE org_id = ?`,
      [id]
    );

    return res.json({ status: true });
  } catch (error) {
    console.error("Delete Customer Error:", error);
    return res.status(500).json({ status: false, message: "Server error" });
  }
};


// Controller: org.Controller.js
exports.deleteBulkCustomers = async (req, res) => {
  try {
    const { checkbox_value } = req.body; // array of IDs

    if (!checkbox_value || !Array.isArray(checkbox_value) || checkbox_value.length === 0) {
      return res.status(400).json({ status: false, message: "No IDs provided" });
    }

    for (let i = 0; i < checkbox_value.length; i++) {
      const id = checkbox_value[i];

      // 1. Get organization info
      const [orgData] = await db.query(
        `SELECT org_name FROM organization WHERE id = ?`,
        [id]
      );

      if (!orgData.length) continue; // skip if org not found

      const orgName = orgData[0].org_name;

      // 2. Soft delete related contacts
      await db.query(
        `UPDATE contact SET delete_status = 2 WHERE org_name = ?`,
        [orgName]
      );

      // 3. Soft delete organization
      await db.query(
        `UPDATE organization SET delete_status = 2 WHERE id = ?`,
        [id]
      );
    }

    return res.json({ status: true });
  } catch (error) {
    console.error("Bulk Delete Error:", error);
    return res.status(500).json({ status: false, message: "Server error" });
  }
};

// controllers/org.controller.js
exports.autocompleteOrg = async (req, res) => {
  try {
    const term = req.query.term;

    if (!term) {
      return res.json([]);
    }

    // from JWT middleware
    const {
      email: sess_eml,
      company_name: session_company,
      company_email: session_comp_email
    } = req.user;

    const [rows] = await db.query(
      `
      SELECT org_name
      FROM organization
      WHERE delete_status = 1
        AND sess_eml = ?
        AND session_company = ?
        AND session_comp_email = ?
        AND org_name LIKE ?
      LIMIT 10
      `,
      [sess_eml, session_company, session_comp_email, `%${term}%`]
    );

    if (!rows.length) {
      return res.json([{ label: "No Organizations Found" }]);
    }

    const result = rows.map(row => ({
      label: row.org_name
    }));

    return res.json(result);

  } catch (error) {
    console.error("Autocomplete Org Error:", error);
    return res.status(500).json({ status: false, message: "Server error" });
  }
};


exports.getOrgDetails = async (req, res) => {
  try {
    console.log("REQ BODY:", req.body);

    const { org_name } = req.body;

    if (!org_name) {
      return res.status(400).json({
        status: false,
        message: "org_name is required"
      });
    }

    const [rows] = await db.query(
      `
      SELECT *
      FROM organization
      WHERE LOWER(TRIM(org_name)) = LOWER(TRIM(?))
      AND IFNULL(delete_status, 1) = 1
      `,
      [org_name]
    );

    console.log("ROWS FOUND:", rows.length);

    if (!rows.length) {
      return res.json({
        status: false,
        message: "Organization notyyy found"
      });
    }

    return res.json({
      status: true,
      data: rows[0]
    });

  } catch (error) {
    console.error("getOrgDetails error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


exports.importOrganizations = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        status: false,
        message: "CSV file is required"
      });
    }

    const results = [];
    const duplicateArray = [];
    let successCount = 0;

    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on("data", (row) => results.push(row))
      .on("end", async () => {
        for (const row of results) {
          const {
            org_name,
            primary_contact,
            email,
            mobile,
            billing_country,
            billing_state,
            billing_city,
            billing_zipcode,
            billing_address,
            shipping_country,
            shipping_state,
            shipping_city,
            shipping_zipcode,
            shipping_address
          } = row;

          // Required fields check (same as CI)
          if (
            !org_name || !primary_contact || !email || !mobile ||
            !billing_country || !billing_state || !billing_city ||
            !billing_zipcode || !billing_address ||
            !shipping_country || !shipping_state ||
            !shipping_city || !shipping_zipcode || !shipping_address
          ) {
            continue;
          }

          // Duplicate check
          const [existing] = await db.query(
            `SELECT id FROM organization WHERE org_name = ? AND email = ?`,
            [org_name, email]
          );

          if (existing.length) {
            duplicateArray.push(org_name);
            continue;
          }

          // Insert organization
          const [orgResult] = await db.query(
            `INSERT INTO organization SET ?`,
            {
              org_name,
              primary_contact,
              email,
              mobile,
              billing_country,
              billing_state,
              billing_city,
              billing_zipcode,
              billing_address,
              shipping_country,
              shipping_state,
              shipping_city,
              shipping_zipcode,
              shipping_address,
              delete_status: 1,
              currentdate: new Date()
            }
          );

          const orgId = orgResult.insertId;

          // Insert primary contact
          await db.query(
            `INSERT INTO contact SET ?`,
            {
              org_id: orgId,
              name: primary_contact,
              email,
              mobile,
              currentdate: new Date()
            }
          );

          successCount++;
        }

        return res.json({
          status: true,
          imported: successCount,
          duplicates: duplicateArray
        });
      });

  } catch (error) {
    console.error("CSV Import Error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


