import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navigation from './components/Navigation';
import Home from './components/Home';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import AddTransaction from './components/AddTransaction';
import EditTransaction from './components/EditTransaction'; 
import Profile from './components/Profile';

function App() {
  return (
    <Router>
      <Navigation />
      
      <div className="container-fluid p-0"> 
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          {/* ✅ FIX 1: Remove the <div className="container"> wrapper from Dashboard */}
          {/* Dashboard now handles its own full-screen layout */}
          <Route path="/dashboard" element={<Dashboard />} />
          
          {/* ✅ FIX 2: Do the same for Profile (since we added a container inside Profile.jsx too) */}
          <Route path="/profile" element={<Profile />} />

          {/* Keep these wrapped because we haven't styled them yet */}
          <Route path="/add" element={<div className="container mt-4"><AddTransaction /></div>} />
          <Route path="/edit/:id" element={<div className="container mt-4"><EditTransaction /></div>} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;