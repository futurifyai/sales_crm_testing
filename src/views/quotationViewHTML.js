module.exports = async (quote) => {
  return `
  <html>
    <head>
      <style>
        body { font-family: Arial; }
        footer { position: fixed; bottom: 10px; }
      </style>
    </head>
    <body>
      <h2>Quotation #${quote.id}</h2>
      <p>Company: ${quote.org_name}</p>
      <p>Total: ₹${quote.after_discount}</p>

      <footer>
        Page TPAGE
      </footer>
    </body>
  </html>
  `;
};
