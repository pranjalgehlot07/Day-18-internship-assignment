const crypto = require("crypto");
const Payment = require("../models/Payment");
const { isDemoMode, getRazorpayInstance } = require("../utils/razorpay");

// POST /api/payments/create-order
const createOrder = async (req, res, next) => {
  try {
    const { productName, amount } = req.body;

    if (!productName || !amount) {
      res.status(400);
      throw new Error("Product name and amount are required");
    }

    if (Number(amount) <= 0) {
      res.status(400);
      throw new Error("Amount must be greater than 0");
    }

    const currency = "INR";
    const amountInPaise = Math.round(Number(amount) * 100);
    const receipt = `receipt_${Date.now()}`;

    let razorpayOrder;
    let mode = "demo";

    if (isDemoMode()) {
      razorpayOrder = {
        id: `order_demo_${Date.now()}`,
        amount: amountInPaise,
        currency,
        receipt,
        status: "created",
      };
      mode = "demo";
    } else {
      const razorpay = getRazorpayInstance();

      razorpayOrder = await razorpay.orders.create({
        amount: amountInPaise,
        currency,
        receipt,
        notes: {
          productName,
        },
      });

      mode = "razorpay";
    }

    const payment = await Payment.create({
      productName,
      amount: Number(amount),
      amountInPaise,
      currency,
      receipt,
      razorpayOrderId: razorpayOrder.id,
      status: "created",
      mode,
    });

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      demoMode: isDemoMode(),
      key: process.env.RAZORPAY_KEY_ID || "",
      payment,
      order: {
        id: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        receipt: razorpayOrder.receipt,
        status: razorpayOrder.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/payments/verify
const verifyPayment = async (req, res, next) => {
  try {
    const {
      paymentId,
      demoStatus,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (!paymentId) {
      res.status(400);
      throw new Error("Payment ID is required");
    }

    const payment = await Payment.findById(paymentId);

    if (!payment) {
      res.status(404);
      throw new Error("Payment record not found");
    }

    // Demo mode verification
    if (isDemoMode() || payment.mode === "demo") {
      if (demoStatus === "failed") {
        payment.status = "failed";
        payment.failureReason = "Payment failed in demo simulation";
        await payment.save();

        return res.status(400).json({
          success: false,
          message: "Payment failed",
          payment,
        });
      }

      payment.status = "success";
      payment.razorpayPaymentId = `pay_demo_${Date.now()}`;
      payment.razorpaySignature = "demo_signature";
      payment.failureReason = "";
      await payment.save();

      return res.status(200).json({
        success: true,
        message: "Payment verified successfully in demo mode",
        payment,
      });
    }

    // Razorpay real test mode verification
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      res.status(400);
      throw new Error("Razorpay verification details are required");
    }

    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (generatedSignature !== razorpay_signature) {
      payment.status = "failed";
      payment.failureReason = "Invalid Razorpay signature";
      await payment.save();

      res.status(400);
      throw new Error("Payment verification failed");
    }

    payment.status = "success";
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    payment.failureReason = "";
    await payment.save();

    res.status(200).json({
      success: true,
      message: "Payment verified successfully",
      payment,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/payments/failure
const markPaymentFailed = async (req, res, next) => {
  try {
    const { paymentId, reason } = req.body;

    if (!paymentId) {
      res.status(400);
      throw new Error("Payment ID is required");
    }

    const payment = await Payment.findById(paymentId);

    if (!payment) {
      res.status(404);
      throw new Error("Payment record not found");
    }

    payment.status = "failed";
    payment.failureReason = reason || "Payment failed or cancelled by user";
    await payment.save();

    res.status(200).json({
      success: true,
      message: "Payment marked as failed",
      payment,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/payments/history
const getPaymentHistory = async (req, res, next) => {
  try {
    const payments = await Payment.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: payments.length,
      payments,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  verifyPayment,
  markPaymentFailed,
  getPaymentHistory,
};