const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth.middleware");
const role = require("../middlewares/role.middleware");
const  {
        createSalesorder,
        getSalesOrderById,
         updateSalesOrder,
         deleteSalesOrder,
         deleteBulkSalesOrders,
         viewSalesOrderPdf
       } = require("../controllers/sales.Controller");



router.post(
    "/create",
    auth,
    role("superadmin", "admin"),
    createSalesorder
)


router.get(
    "/:id",
    auth,
    getSalesOrderById
)

router.put(
  "/update/:id",
  auth,
  role("superadmin", "admin"),
  updateSalesOrder
);


router.delete(
    "/:id/:soid",
    auth,
    deleteSalesOrder
    );


router.post(
  "/delete-bulk",
  auth,
  role("superadmin", "admin"),
 deleteBulkSalesOrders
);


router.get(
  "/view/:id",
  auth,
  viewSalesOrderPdf
);


module.exports = router;