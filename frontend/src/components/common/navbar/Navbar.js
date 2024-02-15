import React from 'react';
import { Link } from 'react-router-dom';
import { Typography, Button, Stack } from '@mui/material';
import { AccountBalance } from '@mui/icons-material';

const Navbar = (props) => {
  const pages = ['home', 'contact', 'about', 'sign-up', 'login'];

  return (
    <Stack direction="row" spacing={2} position="static" sx={{ justifyContent: "space-between", alignItems: "center", backgroundColor: "white", height: "65px", boxShadow: 7, borderRadius: "6px" }}>
      <Link to="/" style={{ textDecoration: 'none', color: 'black' }}>
        <Stack direction="row" spacing={2} sx={{ justifyContent: "center", alignItems: "center", pl: 2 }}>
          <AccountBalance sx={{ color: "black", fontSize: 30 }}></AccountBalance>
          <Typography
            variant="h5"
            noWrap
            sx={{
              mr: 2,
              fontWeight: 500,
              fontSize: 28,
              color: 'black',
              letterSpacing: '.2rem',
              textDecoration: 'none',
            }}
          >
            CyberBank
          </Typography>
        </Stack>
      </Link>
      <Stack
        direction="row"
        spacing={2}
        sx={{ pr: 2, justifyContent: "center", alignItems: "center" }}
      >
        {pages.map((page) => (
          <Link key={page} to={`/${page}`} style={{ textDecoration: 'none', color: 'black' }}>
            <Button
              sx={{ my: 3, color: 'black', display: 'block', fontSize: 18 }}
            >
              {page.split("-").join(" ")}
            </Button>
          </Link>
        ))}
      </Stack>
    </Stack>
  );
}

export default Navbar;