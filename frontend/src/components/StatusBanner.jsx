const StatusBanner = ({ status }) => {
  if (!status.message) {
    return null;
  }

  return (
    <div className={`status-banner ${status.type}`}>
      <strong>{status.title}</strong>
      <span>{status.message}</span>
    </div>
  );
};

export default StatusBanner;