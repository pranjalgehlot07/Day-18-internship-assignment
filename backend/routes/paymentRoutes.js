const express = require("express");
const {
  createOrder,
  verifyPayment,
  markPaymentFailed,
  getPaymentHistory,
} = require("../controllers/paymentController");

const router = express.Router();

router.post("/create-order", createOrder);
router.post("/verify", verifyPayment);
router.post("/failure", markPaymentFailed);
router.get("/history", getPaymentHistory);

module.exports = router;