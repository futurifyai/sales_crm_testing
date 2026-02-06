const db = require("../config/db");
const PDFDocument = require("pdfkit");

const SalesOrderService = require('../services/salesOrder.service');

exports.createSalesorder = async (req, res) => {
  try {
    const body = req.body;

    /* ---------------- PO NUMBER CHECK ---------------- */
    if (body.po_no) {
      const poExists = await SalesOrderService.checkPoNumberExists(body.po_no);
      if (poExists) {
        return res.json({
          status: false,
          message: 'PO number already exists'
        });
      }
    }

    /* ---------------- OPPORTUNITY / QUOTE ---------------- */
    let opportunity_id = body.opportunity_id;
    let quote_id = body.quote_id;

    if (!opportunity_id) {
      opportunity_id = await SalesOrderService.createOpportunity(body);
    }

    if (!quote_id) {
      quote_id = await SalesOrderService.createQuote(body, opportunity_id);
    }

    /* ---------------- NUMERIC CLEANING ---------------- */
    const clean = v => Number(String(v || 0).replace(/,/g, ''));

    const sub_total = clean(body.sub_total);
    const advanced_payment = clean(body.advance_payment);
    const pending_payment = sub_total - advanced_payment;

    /* ---------------- AUTO APPROVAL ---------------- */
    let pay_terms_status = 0;
    let approved_by = '';

    if (await SalesOrderService.noNeedApproval()) {
      pay_terms_status = 1;
      approved_by = 'Auto';
    }

    const workflow = await SalesOrderService.checkAutoApproveLimit();
    if (workflow?.enabled && sub_total <= workflow.price_limit) {
      pay_terms_status = 1;
      approved_by = 'Auto, less than limit';
    }

    /* ---------------- MAIN SALES ORDER DATA ---------------- */
    const salesOrderData = {
      owner: body.owner,
      org_name: body.org_name,
      org_id: body.org_id_act,
      cont_id: body.cnt_id_act,
      subject: body.subject,
      contact_name: body.contact_name,
      quote_id,
      opportunity_id,
      po_no: body.po_no,
      po_date: body.po_date,
      status: body.status,
      carrier: body.carrier === 'other' ? body.other_courier_name : body.carrier,
      sub_totals: sub_total,
      after_discount: clean(body.after_discount),
      overall_discount: clean(body.overallDiscount),
      discount_type: body.discountType,
      advanced_payment,
      pending_payment,
      terms_condition: (body.terms_condition || []).join('<br>'),
      pay_terms_status,
      approved_by,
      currentdate: body.currentdate || new Date().toISOString().slice(0, 10),
      is_renewal: body.is_newed || 0,
      renewal_date: body.renewal_date_cal || body.renewal_date
    };

    /* ---------------- INSERT SALES ORDER ---------------- */
    const salesOrderId = await SalesOrderService.createSalesOrder(salesOrderData);

    /* ---------------- PRODUCT LOOP ---------------- */
    const products = body.product_name || [];

    for (let i = 0; i < products.length; i++) {
      await SalesOrderService.addProductProfit({
        so_id: salesOrderId,
        pro_name: body.product_name[i],
        hsn_code: body.hsn_sac[i],
        sku: body.sku[i],
        pro_gst: body.gst[i],
        so_qty: body.quantity[i],
        so_q_price: clean(body.unit_price[i]),
        so_pro_total: clean(body.total[i]),
        so_after_discount: clean(body.after_discount),
        so_orc: clean(body.total_orc),
        so_owner: body.owner
      });
    }

    /* ---------------- TRACK UPDATES ---------------- */
    await SalesOrderService.updateLead(opportunity_id);
    await SalesOrderService.updateOpportunity(opportunity_id);
    await SalesOrderService.addNotification(salesOrderId);

    return res.json({
      status: true,
      id: salesOrderId
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      status: false,
      message: 'Internal server error'
    });
  }
};


exports.getSalesOrderById = async (req, res) => {
  try {
    const soId = req.params.id; // e.g. 4477

    const [rows] = await db.query(
      "SELECT * FROM salesorder WHERE id = ?",
      [soId]
    );
     console.log(soId)
    if (!rows.length) {
      return res.status(404).json({
        status: false,
        message: "Sales order not found",
      });
    }

    return res.json(rows[0]); // single record
  } catch (error) {
    console.error("getSalesOrderById error:", error);
    return res.status(500).json({
      status: false,
      message: "Server error",
    });
  }
};


exports.updateSalesOrder = async (req, res) => {
  try {
    const soId = req.params.id;
    const body = req.body;

    if (!soId) {
      return res.status(400).json({ status: false, message: "SalesOrder ID required" });
    }

    const result = await SalesOrderService.updateSalesOrder(soId, body, req.user);

    if (!result) {
      return res.json({ status: false });
    }

    return res.json({
      status: true,
      id: soId
    });

  } catch (err) {
    console.error("updateSalesOrder error:", err);
    return res.status(500).json({
      status: false,
      message: "Internal server error"
    });
  }
};


exports.deleteSalesOrder = async (req, res) => {
  const { id, soid } = req.params;

  try {
    const status = await SalesOrderService.deleteSalesOrder(id, soid);

    if (!status) {
      return res.status(404).json({
        status: false,
        message: "Sales order not found"
      });
    }

    res.json({
      status: true,
      message: "Sales order deleted successfully"
    });

  } catch (error) {
    console.error("deleteSalesOrder error:", error);
    res.status(500).json({
      status: false,
      message: "Internal server error"
    });
  }
};


exports.deleteBulkSalesOrders = async (req, res) => {
  try {
    const { checkbox_value } = req.body;

    if (!Array.isArray(checkbox_value) || !checkbox_value.length) {
      return res.status(400).json({
        status: false,
        message: "No sales order IDs provided"
      });
    }

    const deleted = await SalesOrderService.deleteBulk(checkbox_value);

    return res.json({
      status: true,
      deleted_count: deleted,
      deleted_ids: checkbox_value
    });

  } catch (err) {
    console.error("deleteBulkSalesOrders error:", err);
    res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};


exports.viewSalesOrderPdf = async (req, res) => {
  try {
    const id = req.params.id;

    if (!id) {
      return res.status(400).json({
        status: false,
        message: "Sales order ID required"
      });
    }

    // Get HTML content (like CI model->view())
    const htmlData = await SalesOrderService.getSalesOrderPdfData(id);

    if (!htmlData) {
      return res.status(404).json({
        status: false,
        message: "Sales order not found"
      });
    }

    // Create PDF
    const doc = new PDFDocument({ size: "A4", margin: 40 });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `inline; filename=SALESORDER_${id}.pdf`
    );

    doc.pipe(res);

    // PDF content
    doc.fontSize(18).text("Sales Order", { align: "center" });
    doc.moveDown();

    doc.fontSize(12).text(`Company: ${htmlData.org_name}`);
    doc.text(`Subject: ${htmlData.subject}`);
    doc.text(`Order ID: ${id}`);
    doc.moveDown();

    doc.text("Products:", { underline: true });
    doc.moveDown(0.5);

    htmlData.products.forEach((p, i) => {
      doc.text(
        `${i + 1}. ${p.product_name} | Qty: ${p.quantity} | Price: ₹${p.unit_price}`
      );
    });

    // Footer Page Number
    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
      doc.switchToPage(i);
      doc.text(
        `Page ${i + 1} of ${range.count}`,
        0,
        doc.page.height - 50,
        { align: "center" }
      );
    }

    doc.end();

  } catch (err) {
    console.error("PDF view error:", err);
    res.status(500).json({
      status: false,
      message: "Server error"
    });
  }
};