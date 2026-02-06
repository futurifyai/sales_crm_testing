const express = require("express");
const router = express.Router();


const auth = require("../middlewares/auth.middleware");
const validateContact = require("../middlewares/contact.validation");
const role = require("../middlewares/role.middleware");
const upload = require("../middlewares/upload.middleware");

const { 
    createContact ,
    getContactById,
    updateContact,
     deleteContact,
     deleteBulkContact, 
     getOrgDetails,
     getContact,
     importContacts,
     checkContact
    } = require("../controllers/contact.Controller");


// Create Contact API
router.post(
  "/create",
  auth,                    // JWT auth
  role("superadmin", "admin"), // Optional
  validateContact,          // Validation
  createContact
);

router.get(
  "/:id",
  auth,
  role("superadmin", "admin"),
  getContactById
);

router.put(
  "/update",
  auth,
  role("superadmin", "admin"),
  validateContact,
  updateContact
);

router.delete(
  "/:id",
  auth,
  role("superadmin", "admin"),
  validateContact,
  deleteContact
);

router.post(
  "/delete-bulk",
  auth,
  role("superadmin", "admin"),
  deleteBulkContact
);

router.post(
  "/org-details",
  auth,
  role("superadmin", "admin", "user"),
   getOrgDetails
);

router.post(
  "/list",
  auth,
  role("admin", "superadmin"),
  getContact
);

router.post(
  "/import",
  auth,
  role("admin", "superadmin"),
  upload.single("file"), // 👈 same as $_FILES["file"]
  importContacts
);

router.post(
  "/check-contact",
  auth,
  checkContact
);

module.exports = router;
