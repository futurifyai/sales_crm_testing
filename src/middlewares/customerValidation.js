const { body, validationResult } = require("express-validator");

exports.customerValidation = [
  // Conditional rule (like save_method in CI)
  body("org_name")
    .if((value, { req }) =>
      req.body.save_method === "add" || req.body.save_method === "add_org"
    )
    .trim()
    .notEmpty()
    .withMessage("Organization Name is required"),

  body("cust_types")
    .trim()
    .notEmpty()
    .withMessage("Customer Type is required"),

  body("primary_contact")
    .trim()
    .notEmpty()
    .withMessage("Primary Contact is required"),

  body("email")
    .trim()
    .isEmail()
    .withMessage("Email is not valid"),

  body("mobile")
    .matches(/^[0-9]{10}$/)
    .withMessage("Mobile is invalid"),

  body("billing_country").notEmpty().withMessage("Billing Country is required"),
  body("billing_state").notEmpty().withMessage("Billing State is required"),
  body("billing_city").notEmpty().withMessage("Billing City is required"),
  body("billing_zipcode").notEmpty().withMessage("Billing Zipcode is required"),
  body("billing_address").notEmpty().withMessage("Billing Address is required"),

  body("shipping_country").notEmpty().withMessage("Shipping Country is required"),
  body("shipping_state").notEmpty().withMessage("Shipping State is required"),
  body("shipping_city").notEmpty().withMessage("Shipping City is required"),
  body("shipping_zipcode").notEmpty().withMessage("Shipping Zipcode is required"),
  body("shipping_address").notEmpty().withMessage("Shipping Address is required"),

  // 🔴 Final middleware handler
  (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      const formattedErrors = {};
      errors.array().forEach(err => {
        formattedErrors[err.param] = err.msg;
      });

      return res.json({
        st: 202,
        errors: formattedErrors
      });
    }

    next(); // ✅ validation passed
  }
];
