import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navigation from './components/Navigation';
import Home from './components/Home'; // <--- Import Home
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
      
      {/* Remove "container" here so Home page can use full screen */}
      <div className="container-fluid p-0"> 
        <Routes>
          <Route path="/" element={<Home />} />           {/* Home Page */}
          <Route path="/login" element={<Login />} />     {/* Login Page */}
          <Route path="/register" element={<Register />} />
          
          {/* Protected Routes (We wrap them in a container for padding) */}
          <Route path="/dashboard" element={<div className="container mt-4"><Dashboard /></div>} />
          <Route path="/add" element={<div className="container mt-4"><AddTransaction /></div>} />
          <Route path="/edit/:id" element={<div className="container mt-4"><EditTransaction /></div>} />
          <Route path="/profile" element={<div className="container mt-4"><Profile /></div>} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;