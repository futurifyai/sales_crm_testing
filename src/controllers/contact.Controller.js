const db = require("../config/db");
const moment = require("moment");
const fs = require("fs");
const csv = require("csv-parser");

// Helper function (optional, keep if you need it)
const updateId = async (id, tableName, columnName) => {
  // optional legacy logic
};

exports.createContact = async (req, res) => {
  try {
    /**
     * req.user comes from auth.middleware
     * (PHP $_SESSION equivalent)
     */
    // const {
    //   email: sessEmail,
    //   company_name: sessionCompany,
    //   company_email: sessionCompEmail,
    //   name: contactOwner
    // } = req.user;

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

    const customer = "Customer";

    const data = {
      sess_eml: req.user.email,
      session_company: company_name,
      session_comp_email: company_email,
      contact_owner: admin_name,

      name: req.body.name,
      org_name: req.body.org_name,
      email: req.body.email,
      website: req.body.website,
      office_phone: req.body.office_phone,
      mobile: req.body.mobile,
      assigned_to: req.body.assigned_to,
      sla_name: req.body.sla_name,
      report_to: req.body.report_to,
      title: req.body.title,
      department: req.body.department,

      contact_type: customer,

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

      description: req.body.description,
      currentdate: moment().format("YYYY-MM-DD")
    };

    // Insert into MySQL
    const [result] = await db.query(
      "INSERT INTO contact SET ?",
      [data]
    );

    const contactId = result.insertId;

    // Optional legacy function
    await updateId(contactId, "contacts", "contact_id");

    return res.status(201).json({
      status: true,
      message: "Contact created successfully",
      contact_id: contactId
    });

  } catch (error) {
    console.error("Create Contact Error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


exports.getContactById = async (req, res) => {
  try{
    const {id} = req.params;
     const [rows] = await db.query(
      "SELECT * FROM contact WHERE id = ?",
      [id]
     );

     if(rows.length === 0){
      return res.status(404).json({
        status:false,
        message:"Contact not found"
      })
     }
     
     return res.json({
      status:true,
      data:rows[0]
     });

  }catch(error){
     console.error("Get Contact By Id Error:", error);
     return res.status(500).json({
      status: false,
      message: "Server error"
     });
  }
}

exports.updateContact = async (req, res) => {
  try {
    const userId = req.user.id;

    // Fetch session company info
    const [rows] = await db.query(
      `SELECT company_name, company_email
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

    const { company_name, company_email } = rows[0];

    const { id } = req.body;
    if (!id) {
      return res.status(400).json({
        status: false,
        message: "Contact ID is required"
      });
    }

    const data = {
      name: req.body.name,
      org_name: req.body.org_name,
      email: req.body.email,
      website: req.body.website,
      office_phone: req.body.office_phone,
      mobile: req.body.mobile,
      assigned_to: req.body.assigned_to,
      sla_name: req.body.sla_name,
      report_to: req.body.report_to,
      title: req.body.title,
      department: req.body.department,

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

    const [result] = await db.query(
      `UPDATE contact
       SET ?
       WHERE id = ?
         AND session_company = ?
         AND session_comp_email = ?`,
      [data, id, company_name, company_email]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        status: false,
        message: "Contact not found or access denied"
      });
    }

    return res.json({
      status: true,
      message: "Contact updated successfully"
    });

  } catch (error) {
    console.error("Update Contact Error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};

exports.deleteContact = async (req, res) => {
  try{
    const userId = req.user.id;
    //Get company details
    const [users] = await db.query(
      `SELECT company_name, company_email
       FROM admin_users 
       WHERE ID = ?`,
       [userId]
    );
     
    console.log(users)
    if(!users.length){
      return res.status(401).json({
        status: false,
        message: "User not found"
      });
    }

    const { company_name, company_email } = users[0];
    // Contact ID from URL
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        status: false,
        message: "Contact ID is required"
      });
    }

    // Delete contact
    const [result] = await db.query(
      `DELETE FROM contact
       WHERE id = ?
         AND session_company = ?
         AND session_comp_email = ?`,
      [id, company_name, company_email]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        status: false,
        message: "Contact not found or access denied"
      });
    }

    return res.json({
      status: true,
      message: "Contact deleted successfully"
    });
  }catch(error){
   console.error("Delete Contact Error:", error);
       return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
}


exports.deleteBulkContact = async (req, res) => {
  try {
    // From JWT
    const userId = req.user.id;

    // Get company details
    const [users] = await db.query(
      `SELECT company_name, company_email
       FROM admin_users
       WHERE id = ?`,
      [userId]
    );

    if (!users.length) {
      return res.status(401).json({
        status: false,
        message: "User not found"
      });
    }

    const { company_name, company_email } = users[0];

    // IDs from body
    const { checkbox_value } = req.body;

    if (!Array.isArray(checkbox_value) || checkbox_value.length === 0) {
      return res.status(400).json({
        status: false,
        message: "No contact IDs provided"
      });
    }

    // Bulk delete
    // const [result] = await db.query(
    //   `DELETE FROM contact
    //    WHERE id IN (?)
    //      AND session_company = ?
    //      AND session_comp_email = ?`,
    //   [checkbox_value, company_name, company_email]
    // );

    await db.query(
      `UPDATE contact
      SET delete_status = 0
      WHERE id IN (?)
        AND company_name = ?
        AND company_email = ?`,
      [checkbox_value, company_name, company_email]
    );

    return res.json({
      status: true,
      deleted_count: result.affectedRows,
      message: "Contacts deleted successfully"
    });

  } catch (error) {
    console.error("Bulk Delete Contact Error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


exports.getOrgDetails = async (req, res) => {
  try {
    const { org_name } = req.body;
    const userId = req.user.id;

    if (!org_name) {
      return res.status(400).json({
        status: false,
        message: "org_name is required"
      });
    }

    // 🔹 Fetch session company details
    const [users] = await db.query(
      `SELECT company_name, company_email
       FROM admin_users
       WHERE id = ?`,
      [userId]
    );

    if (!users.length) {
      return res.status(401).json({
        status: false,
        message: "User not found"
      });
    }

    // ✅ FIX HERE
    const { company_name, company_email } = users[0];

    // 🔹 Fetch contacts by org
    const [contacts] = await db.query(
      `SELECT *
       FROM contact
       WHERE org_name = ?
         AND session_company = ?
         AND session_comp_email = ?`,
      [org_name, company_name, company_email]
    );

    return res.json({
      status: true,
      data: contacts
    });

  } catch (error) {
    console.error("Get Org Details Error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


exports.getContact = async (req, res) => {
  try {
    const { org_name, cnt_name } = req.body;

    if (!org_name) {
      return res.status(400).json({
        status: false,
        message: "org_name is required"
      });
    }

    // 🔐 Session values from JWT
    const userId = req.user.id;

    // Fetch company info (CI session equivalent)
    const [users] = await db.query(
      `SELECT company_name, company_email
       FROM admin_users
       WHERE id = ?`,
      [userId]
    );

    if (!users.length) {
      return res.status(401).json({
        status: false,
        message: "User not found"
      });
    }

    const { company_name, company_email } = users[0];

    // 🔧 Build dynamic query
    let sql = `
      SELECT id, name, email, mobile, office_phone, org_name
      FROM contact
      WHERE session_company = ?
        AND session_comp_email = ?
        AND org_name = ?
    `;

    const params = [company_name, company_email, org_name];

    // Optional filter (cnt_name)
    if (cnt_name && cnt_name.trim() !== "") {
      sql += " AND name = ?";
      params.push(cnt_name);
    }

    sql += " ORDER BY id DESC";

    const [contacts] = await db.query(sql, params);

    return res.json({
      status: true,
      data: contacts
    });

  } catch (error) {
    console.error("Get Contact Error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


exports.importContacts = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        st: 202,
        msg: "CSV file is required"
      });
    }

    const userId = req.user.id;

    // 🔹 Get session data (CI session equivalent)
    const [users] = await db.query(
      `SELECT email, company_name, company_email, name
       FROM admin_users
       WHERE id = ?`,
      [userId]
    );

    if (!users.length) {
      return res.status(401).json({ st: 202, msg: "User not found" });
    }

    const {
      email,
      company_name,
      company_email,
      name: assigned_to
    } = users[0];

    const data = [];
    const duplicate_array = [];
    let message_array = {};

    // 🔹 Read CSV
    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on("data", (row) => {
        const record = {
          sess_eml: email,
          session_company: company_name,
          session_comp_email: company_email,
          assigned_to,

          name: row["Contact Name"],
          contact_owner: row["Contact Owner"],
          org_name: row["Organization Name"],
          mobile: row["Mobile"],

          billing_country: row["Billing Country"],
          billing_state: row["Billing State"],
          billing_city: row["Billing City"],
          billing_zipcode: row["Billing Zipcode"],
          billing_address: row["Billing Address"],

          shipping_country: row["Shipping Country"],
          shipping_state: row["Shipping State"],
          shipping_city: row["Shipping City"],
          shipping_zipcode: row["Shipping Zipcode"],
          shipping_address: row["Shipping Address"]
        };

        data.push(record);
      })
      .on("end", async () => {
        fs.unlinkSync(req.file.path); // delete temp file

        // 🔴 Validation (same as CI)
        for (const row of data) {
          if (
            !row.name ||
            !row.contact_owner ||
            !row.org_name ||
            !row.mobile ||
            !row.billing_country ||
            !row.billing_state ||
            !row.billing_city ||
            !row.billing_zipcode ||
            !row.billing_address ||
            !row.shipping_country ||
            !row.shipping_state ||
            !row.shipping_city ||
            !row.shipping_zipcode ||
            !row.shipping_address
          ) {
            return res.json({
              st: 202,
              msg: "Import Failed All Fields Are Required"
            });
          }

          // 🔍 Duplicate check (name + org)
          const [existing] = await db.query(
            `SELECT id FROM contact
             WHERE name = ? AND org_name = ?
             AND session_company = ?
             AND session_comp_email = ?`,
            [
              row.name,
              row.org_name,
              company_name,
              company_email
            ]
          );

          if (existing.length) {
            duplicate_array.push({
              name: row.name,
              org_name: row.org_name
            });
          } else {
            await db.query(`INSERT INTO contact SET ?`, row);
          }
        }

        if (duplicate_array.length > 0) {
          return res.json(duplicate_array);
        }

        message_array = {
          st: 200,
          msg: "Data Imported Successfully"
        };

        return res.json(message_array);
      });

  } catch (error) {
    console.error("Import Error:", error);
    return res.status(500).json({
      st: 500,
      msg: "Server error"
    });
  }
};



exports.checkContact = async (req, res) => {
  try {
    const { contact_name } = req.body;
    const userId = req.user.id;

    if (!contact_name) {
      return res.send("");
    }

    // 🔹 Get session data (CI session equivalent)
    const [users] = await db.query(
      `SELECT company_name, company_email
       FROM admin_users
       WHERE id = ?`,
      [userId]
    );

    if (!users.length) {
      return res.send("");
    }

    const { company_name, company_email } = users[0];

    // 🔍 Duplicate check
    const [rows] = await db.query(
      `SELECT id
       FROM contact
       WHERE name = ?
         AND session_company = ?
         AND session_comp_email = ?`,
      [contact_name, company_name, company_email]
    );

    // ❌ Duplicate (same as CI = 202)
    if (rows.length > 0) {
      return res.send(`
        <span style="color:red;font-size:10px;">
          <i class="fa fa-times" aria-hidden="true"></i>&nbsp;Duplicate Entry
        </span>
        <script>
          $('#btnSave').prop('disabled', true);
        </script>
      `);
    }

    // ✅ No duplicate
    return res.send(`
      <script>
        $('#btnSave').prop('disabled', false);
      </script>
    `);

  } catch (error) {
    console.error("Check Contact Error:", error);
    return res.send("");
  }
};





