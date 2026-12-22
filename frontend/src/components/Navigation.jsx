import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Navbar, Nav, Container, Button } from 'react-bootstrap';
import axios from 'axios';
import { useEffect, useState } from 'react';
import config from '../config'; // ✅ Import Config

function Navigation() {
  const navigate = useNavigate();
  const location = useLocation(); // Force re-render on navigation to update login state
  const user = localStorage.getItem('username');
  
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleLogout = async () => {
    try {
      // Backend ko call karo cookie delete karne ke liye
      await axios.post(`${config.API_URL}/logout`);
    } catch (err) {
      console.error("Logout error", err);
    } finally {
      localStorage.removeItem('token');     // Just in case purana pada ho
      localStorage.removeItem('username');  
      navigate('/login');                   
    }
  };
  
  return (
    <Navbar variant="dark" expand="lg" className="navbar-custom sticky-top">
      <Container>
        <Navbar.Brand as={Link} to="/" className="fw-bold">
          💰 Smart Finance
        </Navbar.Brand>
        
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="ms-auto align-items-center">
            
            <Button 
                variant="outline-light" 
                size="sm" 
                className="rounded-circle me-3" 
                onClick={toggleTheme}
            >
                {theme === 'dark' ? '☀️' : '🌙'}
            </Button>

            {!user ? (
              <>
                <Nav.Link as={Link} to="/login">Login</Nav.Link>
                
                <Link 
                  to="/register" 
                  className="btn btn-light text-primary fw-bold ms-2 px-3 rounded-pill text-decoration-none"
                >
                    Sign Up
                </Link>
              </>
            ) : (
              <>

                <Nav.Link as={Link} to="/dashboard">Dashboard</Nav.Link>
                <Nav.Link as={Link} to="/profile">Profile</Nav.Link>
                <Button variant="outline-light" size="sm" onClick={handleLogout} className="ms-2">
                  Logout
                </Button>
              </>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default Navigation;