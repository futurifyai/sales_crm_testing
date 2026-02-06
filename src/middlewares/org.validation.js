const { body, validationResult } = require("express-validator");

exports.updateOrgValidation = [
  body("org_name").notEmpty().withMessage("Organization Name is required"),
  body("cust_types").notEmpty().withMessage("Customer Type is required"),
  body("primary_contact").notEmpty().withMessage("Primary Contact is required"),
  body("email").isEmail().withMessage("Valid email is required"),
  body("mobile").matches(/^\d{10}$/).withMessage("Mobile must be 10 digits"),
  body("billing_country").notEmpty().withMessage("Billing country is required"),
  body("billing_state").notEmpty().withMessage("Billing state is required"),
  body("shipping_country").notEmpty().withMessage("Shipping country is required"),
  body("shipping_state").notEmpty().withMessage("Shipping state is required"),
  body("billing_city").notEmpty().withMessage("Billing city is required"),
  body("billing_zipcode").notEmpty().withMessage("Billing zipcode is required"),
  body("shipping_city").notEmpty().withMessage("Shipping city is required"),
  body("shipping_zipcode").notEmpty().withMessage("Shipping zipcode is required"),
  body("billing_address").notEmpty().withMessage("Billing address is required"),
  body("shipping_address").notEmpty().withMessage("Shipping address is required"),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({
        status: false,
        errors: errors.array()
      });
    }
    next();
  }
];