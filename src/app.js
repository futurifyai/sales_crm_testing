const express = require("express");
const cors = require("cors");

const leadRoutes = require("./routes/lead.routes");
const authRoutes = require("./routes/auth.routes");
const contactRoutes = require("./routes/contact.routes");
const  orgRoutes = require("./routes/org.routes");
const quotaRoutes = require("./routes/quota.routes");
const salesRoutes = require("./routes/sales.routes");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // <--- optional but safe


app.use("/api/auth", authRoutes);
app.use("/api/auth/contact", contactRoutes);
app.use("/api/auth/org", orgRoutes);
app.use("/api/v1/leads", leadRoutes);
app.use("/api/v1/quota", quotaRoutes);
app.use("/api/v1/sales", salesRoutes);

module.exports = app;
