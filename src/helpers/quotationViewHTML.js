const quotationViewHTML = async (quote) => {
  return `
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; font-size: 12px; }
          h2 { margin-bottom: 10px; }
          footer {
            position: fixed;
            bottom: 10px;
            text-align: center;
            font-size: 10px;
          }
        </style>
      </head>
      <body>
        <h2>Quotation #${quote.id}</h2>
        <p><strong>Company:</strong> ${quote.org_name}</p>
        <p><strong>Total:</strong> ₹${quote.after_discount}</p>
        <footer>
          Page TPAGE
        </footer>
      </body>
    </html>
  `;
};

module.exports = quotationViewHTML;
