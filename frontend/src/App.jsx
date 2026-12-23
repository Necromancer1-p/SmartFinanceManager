import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navigation from './components/Navigation';
import Home from './components/Home';
import Login from './components/Login';
import Register from './components/Register';
import VerifyEmail from './components/VerifyEmail';
import Dashboard from './components/Dashboard';
import AddTransaction from './components/AddTransaction';
import EditTransaction from './components/EditTransaction'; 
import Profile from './components/Profile';

function ProtectedRoute({ children }) {
  const user = localStorage.getItem('username');
  return user ? children : <Navigate to="/login" replace />;
}

function App() {
  return (
    <Router>
      <Navigation />
      
      <div className="container-fluid p-0"> 
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          
          {/* ✅ FULL SCREEN PAGES (No Container Wrapper) */}
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/add" element={<ProtectedRoute><AddTransaction /></ProtectedRoute>} />
          <Route path="/edit/:id" element={<ProtectedRoute><EditTransaction /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;