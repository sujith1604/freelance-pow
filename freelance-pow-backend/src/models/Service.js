const mongoose = require("mongoose");

const serviceRoutes = require("./src/routes/serviceRoutes");
app.use("/api/services", serviceRoutes);
const serviceSchema = new mongoose.Schema({
  title: String,
  category: String,
  price: Number,
  createdBy: String
});

module.exports = mongoose.model("Service", serviceSchema);