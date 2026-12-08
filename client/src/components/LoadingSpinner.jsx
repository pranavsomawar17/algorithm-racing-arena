export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="loading-center">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}
