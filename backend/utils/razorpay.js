const Razorpay = require("razorpay");

const hasRazorpayKeys = () => {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
};

const isDemoMode = () => {
  return process.env.DEMO_MODE === "true" || !hasRazorpayKeys();
};

const getRazorpayInstance = () => {
  if (isDemoMode()) {
    return null;
  }

  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

module.exports = {
  hasRazorpayKeys,
  isDemoMode,
  getRazorpayInstance,
};