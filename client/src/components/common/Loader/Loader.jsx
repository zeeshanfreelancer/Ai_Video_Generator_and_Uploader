import './Loader.css';

function Loader({ size = 'medium' }) {
  const sizeClass = `loader-${size}`;

  return (
    <div className={`loader ${sizeClass}`}>
      <div className="loader-spinner"></div>
    </div>
  );
}

export default Loader;