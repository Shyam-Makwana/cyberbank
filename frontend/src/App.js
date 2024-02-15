import React, { useState } from 'react';
import './index.css';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import CustomerSidebar from './components/customer/sidebar/SideBar';
import MerchantSidebar from './components/customer/sidebar/SideBar'; // Another example
import Navbar from './components/common/navbar/Navbar';
import Home from './pages/common/home/Home';
import About from './pages/common/about/About';
import Contact from './pages/common/contact/Contact';
import SignUp from './pages/common/sign-up/SignUp';
import Login from './pages/common/login/Login';

const App = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userType, setUserType] = useState('');

  const renderSidebar = () => {
    switch (userType) {
      case 'customer':
        return <CustomerSidebar setIsLoggedIn={setIsLoggedIn} />;
      case 'merchant':
        return <MerchantSidebar />;
      default:
        return <Navigate to="/" />;
    }
  };

  return (
    <Router>
      {!isLoggedIn && <Navbar />}
      <Routes>
        {isLoggedIn ? (
          <>
            <Route path="/banking" element={renderSidebar()} />
            <Route path="*" element={<Navigate replace to="/banking" />} />
          </>
        ) : (
          <>
            <Route exact path="/" element={<Home />} />
            <Route exact path="/home" element={<Home />} />
            <Route exact path="/contact" element={<Contact />} />
            <Route exact path="/about" element={<About />} />
            <Route exact path="/sign-up" element={<SignUp />} />
            <Route exact path="/login" element={<Login setIsLoggedIn={setIsLoggedIn} setUserType={setUserType} />} />
            <Route path="*" element={<Navigate replace to="/" />} />
          </>
        )}
      </Routes>
    </Router>
  );
}

export default App;