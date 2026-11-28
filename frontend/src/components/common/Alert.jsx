export default function Alert({ type = 'error', message }) {
  if (!message) return null;
  const cls = type === 'success' ? 'alert alert-success' : 'alert alert-error';
  return <div className={cls}>{message}</div>;
}
