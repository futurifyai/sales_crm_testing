const express = require("express");
const router = express.Router();


const auth = require("../middlewares/auth.middleware");
const validateContact = require("../middlewares/contact.validation");
const role = require("../middlewares/role.middleware");
const { customerValidation } = require("../middlewares/customerValidation");
const upload = require("../middlewares/upload.middleware");


const {
       createCustomer,
       getById,
       updateOrganization,
       deleteCustomer, 
       deleteBulkCustomers,
        autocompleteOrg,
        getOrgDetails,
        importOrganizations
     } = require("../controllers/org.Controller");

const { updateOrgValidation } = require("../middlewares/org.validation");





// Create Contact API
router.post(
  "/create",
  auth,                    // JWT auth
  role("superadmin", "admin"), // Optional
  customerValidation,
  createCustomer
);


// const { customerValidation } = require("../middlewares/customerValidation");
// const customerController = require("../controllers/customer.controller");

// router.post(
//   "/customer/save",
//   customerValidation,   // 🔥 middleware here
//   customerController.saveCustomer
// );


router.get(
  "/:id",
  auth,           // optional
  getById
);

router.put(
  "/update",
  auth,
  role("admin", "superadmin"),
  updateOrgValidation,
  updateOrganization
);

// DELETE /api/org/:id
router.delete("/:id", auth, deleteCustomer);

// POST /api/org/delete_bulk
router.post("/delete_bulk", auth, deleteBulkCustomers);
router.get("/autocomplete-org", auth, autocompleteOrg);
// POST: get org details by name
router.post("/org-details", auth, getOrgDetails);
router.post(
  "/import",
  auth,
  upload.single("file"), // 👈 CSV file key
  importOrganizations
);


module.exports = router;
