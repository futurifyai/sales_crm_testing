const express = require("express");
const router = express.Router();


const auth = require("../middlewares/auth.middleware");
 const {quoteValidation} = require("../middlewares/quote.validation");
const  {
    createQuotation,
     getQuotationById, 
     updateQuotation,  
     deleteQuotation, 
     deleteBulkQuotation,
    viewQuotation,
    viewQuotationPage,
    generatePdfAttachment,
    sendEmail
    
    } = require("../controllers/quota.Controller");
const role = require("../middlewares/role.middleware");


router.post(
  "/create",
  auth,                    // JWT auth
  role("superadmin", "admin"), // Optional
 quoteValidation,
 createQuotation
);

router.get(
    "/:quoteId",
    auth,
    getQuotationById
)


router.put(
    "/update",
    auth,
    quoteValidation,
    updateQuotation
)


router.delete(
  "/:id",
  auth,
  deleteQuotation
);


router.post(
  "/delete-bulk",
  auth,
  deleteBulkQuotation
);


router.get("/view/:id", auth, viewQuotation);
router.get("/view/:id/:download", auth, viewQuotation);

// src/routes/quota.routes.js
router.get("/view_page/:id", auth, viewQuotationPage);

router.get(
  "/generate-pdf/:quote_id",
  auth,
  generatePdfAttachment
);

// routes/quotation.routes.js
router.post(
  "/send-email",
  auth,              // JWT middleware (if used)
sendEmail
);

module.exports = router;