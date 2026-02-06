// const { body, validationResult } = require("express-validator");
module.exports = (req, res, next) => {
  const {
    name,
    email,
    mobile,
    org_name
  } = req.body;

  if (!name || name.trim() === "") {
    return res.status(400).json({
      status: false,
      message: "Contact name is required"
    });
  }

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({
      status: false,
      message: "Valid email is required"
    });
  }

  if (mobile && !/^[0-9]{8,15}$/.test(mobile)) {
    return res.status(400).json({
      status: false,
      message: "Invalid mobile number"
    });
  }

  if (!org_name) {
    return res.status(400).json({
      status: false,
      message: "Organization name is required"
    });
  }

  next();
};





// module.exports = (req, res, next) => {
//   const errors = {};

//   const {
//     name,
//     org_name,
//     email,
//     mobile,
//     billing_country,
//     billing_state,
//     shipping_country,
//     shipping_state,
//     billing_city,
//     billing_zipcode,
//     shipping_city,
//     shipping_zipcode,
//     billing_address,
//     shipping_address
//   } = req.body;

//   // Helpers
//   const required = (value) => value && value.toString().trim() !== "";
//   const validEmail = (value) => /^\S+@\S+\.\S+$/.test(value);
//   const validMobile = (value) => /^[0-9]{10}$/.test(value);

//   // Validation rules (same as CI)
//   if (!required(name)) errors.name = "Contact Name is required";
//   if (!required(org_name)) errors.org_name = "Organization Name is required";

//   if (email && !validEmail(email)) {
//     errors.email = "Email is not valid";
//   }

//   if (!required(mobile)) {
//     errors.mobile = "Mobile Number is required";
//   } else if (!validMobile(mobile)) {
//     errors.mobile = "Mobile Number is invalid";
//   }

//   if (!required(billing_country)) errors.billing_country = "Billing Country is required";
//   if (!required(billing_state)) errors.billing_state = "Billing State is required";
//   if (!required(shipping_country)) errors.shipping_country = "Shipping Country is required";
//   if (!required(shipping_state)) errors.shipping_state = "Shipping State is required";
//   if (!required(billing_city)) errors.billing_city = "Billing City is required";
//   if (!required(billing_zipcode)) errors.billing_zipcode = "Billing Zipcode is required";
//   if (!required(shipping_city)) errors.shipping_city = "Shipping City is required";
//   if (!required(shipping_zipcode)) errors.shipping_zipcode = "Shipping Zipcode is required";
//   if (!required(billing_address)) errors.billing_address = "Billing Address is required";
//   if (!required(shipping_address)) errors.shipping_address = "Shipping Address is required";

//   // ❌ If validation fails (same as CI run() == FALSE)
//   if (Object.keys(errors).length > 0) {
//     return res.json({
//       st: 202,
//       ...errors
//     });
//   }

//   // ✅ Validation passed
//   next();
// };

