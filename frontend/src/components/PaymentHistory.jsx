const statusLabel = {
  created: "Created",
  success: "Success",
  failed: "Failed",
};

const PaymentHistory = ({ payments, onRefresh }) => {
  return (
    <section className="history-section">
      <div className="section-heading">
        <div>
          <h2>Payment History</h2>
          <p>All created, successful and failed payment records from MongoDB.</p>
        </div>
        <button onClick={onRefresh} className="secondary-btn">
          Refresh
        </button>
      </div>

      {payments.length === 0 ? (
        <p className="empty-text">No payments found yet.</p>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Mode</th>
                <th>Order ID</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment._id}>
                  <td>{payment.productName}</td>
                  <td>₹{payment.amount}</td>
                  <td>
                    <span className={`pill ${payment.status}`}>
                      {statusLabel[payment.status] || payment.status}
                    </span>
                    {payment.failureReason && (
                      <small className="reason">{payment.failureReason}</small>
                    )}
                  </td>
                  <td>{payment.mode}</td>
                  <td className="mono">{payment.razorpayOrderId}</td>
                  <td>{new Date(payment.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default PaymentHistory;