const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");


router.post("/register", authController.register);
router.post("/activate/:id", authController.activateAccount);
router.post("/login", authController.auth);

module.exports = router;