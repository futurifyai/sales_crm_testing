const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth.middleware");
const role = require("../middlewares/role.middleware");
const upload = require("../middlewares/upload.middleware");
 const{ leadValidation }  = require("../middlewares/lead.validation");

const {

      createLead,
      getById, 
      updateLead,
      deleteLead ,
      deleteBulkLeads ,
      getAssignedLeadsSummary,
      ajaxListAssigned
        
     } = require("../controllers/lead.controller");

// router.get("/", leadController.getAllLeads);
router.post(
     "/create",
      auth, 
      role("superadmin", "admin"), // Optional
      leadValidation,
      createLead
    );

router.get(
    "/:id",
     auth, 
     getById
    );

router.put(
    "/update",
     auth,
    leadValidation, 
     updateLead
    );

router.delete(
    "/:id",
    auth,
    deleteLead
)

router.post(
    "/delete_bulk",
     auth, 
     deleteBulkLeads
    );

router.get(
        "/assigned-summary",
        auth,
       getAssignedLeadsSummary
)

router.post(
    "/ajax-list-assigned",
     auth,
     ajaxListAssigned
)

module.exports = router;
