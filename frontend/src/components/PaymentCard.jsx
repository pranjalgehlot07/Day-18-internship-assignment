const PaymentCard = ({ product, onPay, loading }) => {
  return (
    <div className="product-card">
      <div className="product-image">💳</div>
      <div>
        <h2>{product.name}</h2>
        <p>{product.description}</p>
      </div>
      <div className="price-row">
        <span>Amount</span>
        <strong>₹{product.price}</strong>
      </div>
      <button disabled={loading} onClick={() => onPay(product)} className="pay-btn">
        {loading ? "Processing..." : "Pay Now"}
      </button>
    </div>
  );
};

export default PaymentCard;