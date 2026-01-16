import { Link } from 'react-router-dom';

function Home() {
  return (
    <>
      {/* Background Animation */}
      <div className="area">
        <ul className="circles">
            <li></li><li></li><li></li><li></li><li></li>
            <li></li><li></li><li></li><li></li><li></li>
        </ul>
      </div>

      <div className="container d-flex flex-column justify-content-center align-items-center vh-100 text-center animate-fade-in" style={{ position: 'relative', zIndex: 1 }}>
        
        <div className="card p-5 shadow-lg" style={{ maxWidth: '600px', background: 'rgba(255,255,255,0.85)' }}>
          <h1 className="display-4 fw-bold text-primary mb-3">💰 Smart Finance</h1>
          <p className="lead text-dark mb-4">
            Take control of your money with our intelligent tracking system. 
            Manage income, track expenses, and visualize your financial growth.
          </p>

          <div className="d-grid gap-3 d-sm-flex justify-content-center">
            <Link to="/login" className="btn btn-primary btn-lg px-5 shadow-sm">
              Login
            </Link>
            <Link to="/register" className="btn btn-outline-dark btn-lg px-5 shadow-sm">
              Register
            </Link>
          </div>
        </div>

        <footer className="mt-5 text-white-50">
          <small>&copy; 2026 Smart Finance Manager | Designed by Parth</small>
        </footer>
      </div>
    </>
  );
}

export default Home;