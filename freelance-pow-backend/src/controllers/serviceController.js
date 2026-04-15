const Service = require("../models/Service");

// GET all services
exports.getServices = async (req, res) => {
  try {
    const services = await Service.find();
    res.json(services);
  } catch (err) {
    res.status(500).json({ message: "Error fetching services" });
  }
};

// ADD service
exports.createService = async (req, res) => {
  try {
    const { title, category, price, createdBy } = req.body;

    const newService = new Service({
      title,
      category,
      price,
      createdBy
    });

    await newService.save();

    res.json(newService);
  } catch (err) {
    res.status(500).json({ message: "Error creating service" });
  }
};