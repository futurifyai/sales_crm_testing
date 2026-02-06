
const db = require("../config/db");
const { clean } = require("../helpers/number.helper");
module.exports = {
  checkPoNumberExists: async (po_no) => {
    const [row] = await db.query(
      'SELECT id FROM salesorder WHERE po_no = ? LIMIT 1',
      [po_no]
    );
    return row.length > 0;
  },

  createOpportunity: async (data) => {
    const [res] = await db.query(
      'INSERT INTO opportunity (name) VALUES (?)',
      [data.opp_name]
    );
    return res.insertId;
  },

  createQuote: async (data, oppId) => {
    const [res] = await db.query(
      'INSERT INTO quote (opportunity_id) VALUES (?)',
      [oppId]
    );
    return res.insertId;
  },

  createSalesOrder: async (data) => {
    const [res] = await db.query('INSERT INTO salesorder SET ?', data);
    return res.insertId;
  },

  addProductProfit: async (data) => {
    await db.query('INSERT INTO product_wise_profit SET ?', data);
  },

  updateLead: async (oppId) => {
    await db.query(
      'UPDATE lead SET track_status="salesorder" WHERE opportunity_id=?',
      [oppId]
    );
  },

  updateOpportunity: async (oppId) => {
    await db.query(
      'UPDATE opportunity SET stage="Closed Won" WHERE opportunity_id=?',
      [oppId]
    );
  },

  addNotification: async (soId) => {
  await db.query(
    'INSERT INTO notification (so_id, noti_for, created_date) VALUES (?, "salesorders", ?)',
    [soId, new Date()]
  );
}
,

updateSalesOrder: async (soId, body, user) => {
    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      /* ---------------- BASIC CALCULATIONS ---------------- */
      const initial_total = clean(body.initial_total);
      const unit_price = body.unit_price?.map(clean) || [];
      const total = body.total?.map(clean) || [];
      const after_discount = clean(body.after_discount);
      const sub_total = clean(body.sub_total);
      const total_orc = clean(body.total_orc);
      const advanced_payment = clean(body.advance_payment);
      const pending_payment = sub_total - advanced_payment;

      const renewaldate = body.renewal_date_cal || body.renewal_date;

      const carrier =
        body.carrier === "other" ? body.other_courier_name : body.carrier;

      /* ---------------- SALESORDER UPDATE ---------------- */
      const salesOrderData = {
        org_name: body.org_name,
        subject: body.subject,
        contact_name: body.contact_name,
        opp_name: body.opp_name,
        pending: body.pending,
        quote_id: body.quote_id,
        excise_duty: body.excise_duty,
        due_date: body.due_date,
        po_date: body.po_date,
        po_no: body.po_no,
        courier_docket_no: body.courier_docket_no,
        carrier,
        status: body.status,
        sales_commision: body.sales_commission,
        payment_terms: body.paymentTerms,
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
        type: body.type_hidden,
        pro_dummy_id: body.product_Id?.join("<br>") || "",
        salesorder_item_type: body.salesorder_item_type?.join("<br>") || "",
        product_name: body.product_name?.join("<br>") || "",
        hsn_sac: body.hsn_sac?.join("<br>") || "",
        sku: body.sku?.join("<br>") || "",
        gst: body.gst?.join("<br>") || "",
        quantity: body.quantity?.join("<br>") || "",
        unit_price: unit_price.join("<br>"),
        total: total.join("<br>"),
        pro_description: body.pro_description?.join("<br>") || "",
        initial_total,
        discount: body.discount,
        discount_type: body.discountType,
        overall_discount: clean(body.overallDiscount),
        after_discount,
        sub_totals: sub_total,
        advanced_payment,
        pending_payment,
        profit_by_user: clean(body.profit_by_user),
        terms_condition: body.terms_condition?.join("<br>") || "",
        customer_company_name: body.customer_company_name,
        customer_name: body.customer_name,
        customer_email: body.customer_email,
        customer_mobile: body.customer_mobile,
        microsoft_lan_no: body.microsoft_lan_no,
        promo_id: body.promo_id,
        customer_address: body.customer_address,
        estimate_purchase_price: body.estimate_purchase_price?.join("<br>") || "",
        initial_estimate_purchase_price: body.initial_est_purchase_price?.join("<br>") || "",
        total_estimate_purchase_price: clean(body.total_est_purchase_price),
        total_orc,
        product_line: body.product_name?.length || 0,
        is_renewal: body.is_newed,
        renewal_date: renewaldate,
        igst: body.igst?.join("<br>") || "",
        cgst: body.cgst?.join("<br>") || "",
        sgst: body.sgst?.join("<br>") || "",
        sub_total_with_gst: body.sub_total_with_gst?.join("<br>") || "",
        extra_charge_label: body.extra_charge?.join("<br>") || "",
        extra_charge_value: body.extra_chargevalue?.join("<br>") || "",
        pro_discount: body.discount_price?.join("<br>") || "",
        total_igst: clean(body.total_igst),
        total_cgst: clean(body.total_cgst),
        total_sgst: clean(body.total_sgst),
        currentdate: body.currentdate || new Date()
      };

      const [updateRes] = await conn.query(
        "UPDATE salesorder SET ? WHERE id = ?",
        [salesOrderData, soId]
      );

      if (!updateRes.affectedRows) {
        await conn.rollback();
        return false;
      }

      /* ---------------- PURCHASE ORDER UPDATE ---------------- */
      await conn.query(
        `UPDATE purchaseorder SET 
          product_name = ?, 
          unit_price = ?, 
          quantity = ?
         WHERE saleorder_id = ?`,
        [
          body.product_name?.join("<br>"),
          body.estimate_purchase_price?.join("<br>"),
          body.quantity?.join("<br>"),
          soId
        ]
      );

      /* ---------------- PRODUCT PROFIT UPSERT ---------------- */
      for (let i = 0; i < body.product_name.length; i++) {
        const [existing] = await conn.query(
          "SELECT id FROM product_wise_profit WHERE so_id = ? AND pro_name = ?",
          [soId, body.product_name[i]]
        );

        const productData = {
          hsn_code: body.hsn_sac[i],
          sku: body.sku[i],
          pro_gst: body.gst[i],
          so_qty: body.quantity[i],
          so_q_price: unit_price[i],
          so_pro_total: total[i],
          so_after_discount: after_discount,
          so_orc: total_orc
        };

        if (existing.length) {
          await conn.query(
            "UPDATE product_wise_profit SET ? WHERE id = ?",
            [productData, existing[0].id]
          );
        } else {
          await conn.query(
            "INSERT INTO product_wise_profit SET ?",
            {
              ...productData,
              so_id: soId,
              pro_name: body.product_name[i],
              sess_eml: user.email,
              session_company: user.company_name,
              session_comp_email: user.company_email,
              so_owner: body.owner,
              so_created_date: new Date()
            }
          );
        }
      }

      await conn.commit();
      return true;

    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
},
deleteSalesOrder: async (id, soid) => {
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    // Delete sales order
    const [soRes] = await conn.query(
      "DELETE FROM salesorder WHERE id = ?",
      [id]
    );

    if (!soRes.affectedRows) {
      await conn.rollback();
      return false;
    }

    // Delete related products
    await conn.query(
      "DELETE FROM product_wise_profit WHERE so_id = ?",
      [soid]
    );

    await conn.commit();
    return true;

  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
},

deleteBulk: async (ids) => {
    const conn = await db.getConnection();

    try {
      await conn.beginTransaction();

      // Delete sales orders
      const [res1] = await conn.query(
        "DELETE FROM salesorder WHERE id IN (?)",
        [ids]
      );

      // Delete related product profits
      await conn.query(
        "DELETE FROM product_wise_profit WHERE so_id IN (?)",
        [ids]
      );

      await conn.commit();
      return res1.affectedRows;

    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
},

/* --------------------------------------------------
   * GET SALES ORDER DATA FOR PDF
   * -------------------------------------------------- */
  getSalesOrderPdfData: async (soId) => {
    const conn = await db.getConnection();

    try {
      /* ---------- SALES ORDER ---------- */
      const [orderRows] = await conn.query(
        `SELECT 
          id,
          org_name,
          subject,
          contact_name,
          customer_name,
          customer_email,
          customer_mobile,
          billing_address,
          shipping_address,
          sub_totals,
          advanced_payment,
          pending_payment,
          currentdate
        FROM salesorder
        WHERE id = ?`,
        [soId]
      );

      if (!orderRows.length) return null;

      /* ---------- PRODUCTS ---------- */
      const [productRows] = await conn.query(
        `SELECT
          product_name,
          quantity,
          unit_price,
          total,
          gst,
          hsn_sac
        FROM salesorder
        WHERE saleorder_id = ?`,
        [soId]
      );

      /* ---------- FINAL OBJECT ---------- */
      return {
        salesorder: orderRows[0],
        products: productRows
      };

    } catch (err) {
      throw err;
    } finally {
      conn.release();
    }
  },
  noNeedApproval: async () => true,
  checkAutoApproveLimit: async () => ({ enabled: false })
};










