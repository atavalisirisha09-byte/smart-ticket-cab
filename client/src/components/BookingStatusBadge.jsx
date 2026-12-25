export default function BookingStatusBadge({ status = 'Confirmed' }) {
  const normalized = status.toLowerCase();
  const variant =
    normalized === 'confirmed'
      ? 'badge-success'
      : normalized === 'cancelled'
        ? 'badge-danger'
        : 'badge-warning';
  return <span className={`badge ${variant}`}>{status}</span>;
}