const { body, validationResult } = require("express-validator");

exports.leadValidation = [

  // 🔹 Basic details
  body("name")
    .notEmpty().withMessage("Name is required")
    .trim(),

  body("org_name")
    .notEmpty().withMessage("Organization is required")
    .trim(),

  body("mobile")
    .optional({ checkFalsy: true })
    .matches(/^[0-9]{10}$/)
    .withMessage("Mobile Number is not valid")
    .trim(),

  body("email")
    .optional({ checkFalsy: true })
    .isEmail()
    .withMessage("Email is not valid")
    .trim(),

  body("lead_source")
    .notEmpty().withMessage("Lead Source is required")
    .trim(),

  body("lead_status")
    .notEmpty().withMessage("Lead Status is required")
    .trim(),

  // 🔹 Billing / Shipping
  body("billing_country")
    .notEmpty().withMessage("Billing Country is required")
    .trim(),

  body("billing_state")
    .notEmpty().withMessage("Billing State is required")
    .trim(),

  body("shipping_country")
    .notEmpty().withMessage("Shipping Country is required")
    .trim(),

  body("shipping_state")
    .notEmpty().withMessage("Shipping State is required")
    .trim(),

  body("billing_city")
    .notEmpty().withMessage("Billing City is required")
    .trim(),

  body("billing_zipcode")
    .notEmpty().withMessage("Billing Zipcode is required")
    .trim(),

  body("shipping_city")
    .notEmpty().withMessage("Shipping City is required")
    .trim(),

  body("shipping_zipcode")
    .notEmpty().withMessage("Shipping Zipcode is required")
    .trim(),

  body("billing_address")
    .notEmpty().withMessage("Billing Address is required")
    .trim(),

  body("shipping_address")
    .notEmpty().withMessage("Shipping Address is required")
    .trim(),

  // 🔹 Product arrays (same as product_name[])
  body("product_name")
    .isArray({ min: 1 })
    .withMessage("Product is required"),

  body("quantity")
    .isArray({ min: 1 })
    .withMessage("Product Quantity is required"),

  body("unit_price")
    .isArray({ min: 1 })
    .withMessage("Per Product Price is required"),

  body("total")
    .isArray({ min: 1 })
    .withMessage("Total Price is required"),

  // 🔹 Totals
  body("initial_total")
    .notEmpty().withMessage("Initial Total is required")
    .trim(),

  body("discount")
    .notEmpty().withMessage("Discount is required")
    .trim(),

  body("sub_total")
    .notEmpty().withMessage("Sub Total is required")
    .trim(),

  // 🔴 FINAL ERROR HANDLER (CI style JSON)
  (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(422).json({
        st: 202,
        errors: errors.array().reduce((acc, err) => {
          acc[err.param] = err.msg;
          return acc;
        }, {})
      });
    }

    next();
  }
];
