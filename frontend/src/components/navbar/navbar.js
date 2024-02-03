import React from 'react';
import { Link } from 'react-router-dom';

const Navbar = () => {
  return (
    <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 20px', backgroundColor: '#f0f0f0' }}>
      <div>
        <Link to="/" style={{ textDecoration: 'none', color: 'black', fontSize: '24px' }}>
          CyberBank
        </Link>
      </div>
      <div>
        <Link to="/home" style={{ marginRight: '20px', textDecoration: 'none', color: 'black' }}>Home</Link>
        <Link to="/user" style={{ textDecoration: 'none', color: 'black' }}>User</Link>
      </div>
    </nav>
  );
}

export default Navbar;