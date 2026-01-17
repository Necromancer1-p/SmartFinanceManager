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
          
          {/* ✅ FULL SCREEN PAGES (No Container Wrapper) */}
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/add" element={<AddTransaction />} />      {/* Updated */}
          <Route path="/edit/:id" element={<EditTransaction />} /> {/* Updated */}
          <Route path="/profile" element={<Profile />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;