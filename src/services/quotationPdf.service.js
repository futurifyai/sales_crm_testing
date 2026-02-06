const fs = require("fs");
const path = require("path");
const pdf = require("html-pdf-node");
const quotationViewHTML = require("../views/quotationViewHTML");

exports.generateQuotationPdfAttachment = async (quote) => {
  /* 1️⃣ Generate HTML */
  const html = await quotationViewHTML(quote);

  /* 2️⃣ Generate PDF */
  const file = { content: html };
  const options = {
    format: "A4",
    margin: { top: 20, bottom: 20 }
  };

  const pdfBuffer = await pdf.generatePdf(file, options);

  /* 3️⃣ Save file */
  const fileName = `QUOTATION_${quote.id}.pdf`;
  const savePath = path.join(
    __dirname,
    "../../assets/img",
    fileName
  );

  fs.writeFileSync(savePath, pdfBuffer);

  /* 4️⃣ Return path (same as CI) */
  return savePath;
};
