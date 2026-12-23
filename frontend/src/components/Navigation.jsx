import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { Navbar, Nav, Container, Button } from 'react-bootstrap';
import { Wallet, Sun, Moon, LogOut } from 'lucide-react';
import axios from 'axios';
import { useEffect, useState } from 'react';
import config from '../config'; // ✅ Import Config

function Navigation() {
  const navigate = useNavigate();
  useLocation(); // Force re-render on navigation to update login state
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
        <Navbar.Brand as={Link} to="/" className="fw-bold d-inline-flex align-items-center gap-2">
          <Wallet size={22} /> Smart Finance
        </Navbar.Brand>
        
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="ms-auto align-items-center">
            
            <Button 
                variant="outline-light" 
                size="sm" 
                className="rounded-circle me-3 d-inline-flex align-items-center justify-content-center" 
                style={{ width: '34px', height: '34px' }}
                onClick={toggleTheme}
                aria-label="Toggle theme"
            >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </Button>

            {!user ? (
              <>
                <Nav.Link as={NavLink} to="/login">Login</Nav.Link>
                
                <Link 
                  to="/register" 
                  className="btn btn-light text-primary fw-bold ms-2 px-3 rounded-pill text-decoration-none"
                >
                    Sign Up
                </Link>
              </>
            ) : (
              <>
                <Nav.Link as={NavLink} to="/dashboard">Dashboard</Nav.Link>
                <Nav.Link as={NavLink} to="/profile" className="d-inline-flex align-items-center gap-2">
                  <span
                    className="rounded-circle bg-light text-primary fw-bold d-inline-flex align-items-center justify-content-center"
                    style={{ width: '26px', height: '26px', fontSize: '0.75rem' }}
                  >
                    {user.slice(0, 2).toUpperCase()}
                  </span>
                  <span>{user}</span>
                </Nav.Link>
                <Button variant="outline-light" size="sm" onClick={handleLogout} className="ms-2 d-inline-flex align-items-center gap-1 rounded-pill px-3">
                  <LogOut size={14} /> Logout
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