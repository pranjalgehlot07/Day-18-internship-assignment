import { useEffect, useState } from "react";
import PaymentCard from "./components/PaymentCard";
import PaymentHistory from "./components/PaymentHistory";
import StatusBanner from "./components/StatusBanner";
import {
  createPaymentOrder,
  verifyPayment,
  markPaymentFailure,
  getPaymentHistory,
} from "./api/paymentApi";

const product = {
  name: "Premium Wireless Headphones",
  description:
    "High-quality wireless headphones with noise cancellation and fast charging.",
  price: 499,
};

function App() {
  const [loading, setLoading] = useState(false);
  const [payments, setPayments] = useState([]);
  const [currentPayment, setCurrentPayment] = useState(null);
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  const [status, setStatus] = useState({
    type: "",
    title: "",
    message: "",
  });

  const loadPaymentHistory = async () => {
    try {
      const data = await getPaymentHistory();
      setPayments(data.payments || []);
    } catch (error) {
      console.log(error);
      setStatus({
        type: "error",
        title: "History Error",
        message: "Unable to load payment history.",
      });
    }
  };

  useEffect(() => {
    loadPaymentHistory();
  }, []);

  const handlePayNow = async (selectedProduct) => {
    try {
      setLoading(true);
      setStatus({
        type: "info",
        title: "Creating Order",
        message: "Please wait while we create your payment order.",
      });

      const data = await createPaymentOrder({
        productName: selectedProduct.name,
        amount: selectedProduct.price,
      });

      if (!data.success) {
        throw new Error(data.message || "Unable to create order");
      }

      setCurrentPayment(data.payment);

      if (data.demoMode) {
        setStatus({
          type: "info",
          title: "Demo Mode Active",
          message:
            "Razorpay keys are not added, so you can simulate success or failure.",
        });

        setDemoModalOpen(true);
        await loadPaymentHistory();
        return;
      }

      openRazorpayCheckout(data);
    } catch (error) {
      console.log(error);
      setStatus({
        type: "error",
        title: "Order Failed",
        message:
          error.response?.data?.message ||
          error.message ||
          "Something went wrong while creating order.",
      });
    } finally {
      setLoading(false);
    }
  };

  const openRazorpayCheckout = (orderData) => {
    const options = {
      key:
        orderData.key ||
        import.meta.env.VITE_RAZORPAY_KEY_ID ||
        "",
      amount: orderData.order.amount,
      currency: orderData.order.currency,
      name: "Pranjal E-Commerce Store",
      description: orderData.payment.productName,
      order_id: orderData.order.id,

      handler: async function (response) {
        try {
          setStatus({
            type: "info",
            title: "Verifying Payment",
            message: "Payment completed. Verifying payment signature...",
          });

          const verifyData = await verifyPayment({
            paymentId: orderData.payment._id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });

          setStatus({
            type: "success",
            title: "Payment Successful",
            message: verifyData.message || "Payment verified successfully.",
          });

          await loadPaymentHistory();
        } catch (error) {
          console.log(error);
          setStatus({
            type: "error",
            title: "Verification Failed",
            message:
              error.response?.data?.message ||
              "Payment verification failed.",
          });
        }
      },

      prefill: {
        name: "Pranjal Gehlot",
        email: "pranjal@example.com",
        contact: "9999999999",
      },

      notes: {
        project: "Day 18 Payment Gateway Integration",
      },

      theme: {
        color: "#2563eb",
      },

      modal: {
        ondismiss: async function () {
          await markPaymentFailure({
            paymentId: orderData.payment._id,
            reason: "Payment popup closed by user",
          });

          setStatus({
            type: "error",
            title: "Payment Cancelled",
            message: "User closed the Razorpay payment window.",
          });

          await loadPaymentHistory();
        },
      },
    };

    const razorpay = new window.Razorpay(options);
    razorpay.open();
  };

  const handleDemoSuccess = async () => {
    try {
      if (!currentPayment?._id) {
        return;
      }

      setLoading(true);

      const data = await verifyPayment({
        paymentId: currentPayment._id,
        demoStatus: "success",
      });

      setStatus({
        type: "success",
        title: "Payment Successful",
        message: data.message || "Demo payment completed successfully.",
      });

      setDemoModalOpen(false);
      setCurrentPayment(null);
      await loadPaymentHistory();
    } catch (error) {
      console.log(error);
      setStatus({
        type: "error",
        title: "Payment Failed",
        message:
          error.response?.data?.message ||
          "Demo payment success simulation failed.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFailure = async () => {
    try {
      if (!currentPayment?._id) {
        return;
      }

      setLoading(true);

      await markPaymentFailure({
        paymentId: currentPayment._id,
        reason: "Payment failed in demo simulation",
      });

      setStatus({
        type: "error",
        title: "Payment Failed",
        message: "Demo payment failed successfully for testing.",
      });

      setDemoModalOpen(false);
      setCurrentPayment(null);
      await loadPaymentHistory();
    } catch (error) {
      console.log(error);
      setStatus({
        type: "error",
        title: "Failure Error",
        message:
          error.response?.data?.message ||
          "Unable to update failed payment status.",
      });
    } finally {
      setLoading(false);
    }
  };

  const closeDemoModal = async () => {
    if (currentPayment?._id) {
      await markPaymentFailure({
        paymentId: currentPayment._id,
        reason: "Demo payment modal closed by user",
      });

      setStatus({
        type: "error",
        title: "Payment Cancelled",
        message: "Payment was cancelled by closing the demo modal.",
      });

      await loadPaymentHistory();
    }

    setDemoModalOpen(false);
    setCurrentPayment(null);
  };

  return (
    <div className="app">
      <header className="hero-section">
        <div>
          <p className="tag">DOT Analytics Internship Program</p>
          <h1>Payment Gateway Integration</h1>
          <p className="subtitle">
            Razorpay test gateway / demo payment pipeline with payment status
            tracking and MongoDB history.
          </p>
        </div>
      </header>

      <main className="main-layout">
        <section className="left-panel">
          <PaymentCard
            product={product}
            onPay={handlePayNow}
            loading={loading}
          />

          <StatusBanner status={status} />

          <div className="flow-box">
            <h3>Payment Flow</h3>
            <ul>
              <li>Create order from backend API</li>
              <li>Open Razorpay checkout or demo simulation</li>
              <li>Verify payment status</li>
              <li>Store success or failure result in MongoDB</li>
              <li>Display payment history dynamically</li>
            </ul>
          </div>
        </section>

        <section className="right-panel">
          <PaymentHistory
            payments={payments}
            onRefresh={loadPaymentHistory}
          />
        </section>
      </main>

      {demoModalOpen && (
        <div className="modal-overlay">
          <div className="demo-modal">
            <button className="close-btn" onClick={closeDemoModal}>
              ×
            </button>

            <div className="modal-icon">💳</div>
            <h2>Demo Payment Mode</h2>
            <p>
              Razorpay test keys are not active. Use these buttons to test both
              success and failure payment states.
            </p>

            <div className="modal-details">
              <span>Product</span>
              <strong>{currentPayment?.productName}</strong>
            </div>

            <div className="modal-details">
              <span>Amount</span>
              <strong>₹{currentPayment?.amount}</strong>
            </div>

            <div className="modal-actions">
              <button
                className="success-btn"
                onClick={handleDemoSuccess}
                disabled={loading}
              >
                Simulate Success
              </button>

              <button
                className="failure-btn"
                onClick={handleDemoFailure}
                disabled={loading}
              >
                Simulate Failure
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;