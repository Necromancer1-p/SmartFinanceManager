import { Link, useNavigate } from 'react-router-dom';
import { Navbar, Nav, Container, Button } from 'react-bootstrap';
import axios from 'axios';

function Navigation() {
  const navigate = useNavigate();
  
  // Check if user is logged in (Simple check: is there a username?)
  const user = localStorage.getItem('username');

  const handleLogout = async () => {
    try {
      // Call Backend to logout (optional, but good for clearing cookies)
      await axios.post('http://localhost:5000/logout', {}, { withCredentials: true });
      
      // Clear Local Storage
      localStorage.removeItem('username');
      navigate('/');
    } catch (err) {
      console.log("Logout Error", err);
    }
  };

  return (
    <Navbar bg="dark" variant="dark" expand="lg">
      <Container>
        <Navbar.Brand as={Link} to="/dashboard">💰 Smart Finance</Navbar.Brand>
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="ms-auto">
            {!user ? (
              <>
                <Nav.Link as={Link} to="/">Login</Nav.Link>
                <Nav.Link as={Link} to="/register">Register</Nav.Link>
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