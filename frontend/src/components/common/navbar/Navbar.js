import { useMemo } from 'react';
import useAuth from '../../../hooks/useAuth';
import { Link } from 'react-router-dom';
import { Box, Button, Stack } from '@mui/material';
import Logo from "../../../assests/images/logo.png";
import { useTheme } from '@mui/material/styles';
import './Button.css';

const Navbar = () => {

  const { token, logout } = useAuth();
  const theme = useTheme();

  const buttonTheme = useMemo(() => {
    return {
      my: 3, color: theme.mainColor, fontSize: "18px", fontWeight: "bold", borderRadius: "7px",
      '&:hover': {
        backgroundColor: theme.mainColor, color: 'white', fontSize: "18px", fontWeight: "bold", borderRadius: "7px"
      },
    }
  }, [theme.mainColor]);

  const pages = ['home', 'contact', 'about'];

  return (
    <Stack direction="row" spacing={2} position="fixed" sx={{ zIndex: 1100, justifyContent: "space-between", alignItems: "center", backgroundColor: "white", height: "65px", top: 0, width: "100%", borderRadius: "6px" }}>
      <Link to="/" sx={{ textDecoration: 'none', color: 'black' }}>
        <Stack direction="row" spacing={2} sx={{ justifyContent: "center", alignItems: "center", pl: 2 }}>
          <Box
            component="img"
            sx={{
              height: 60,
            }}
            alt="CyberBank Logo"
            src={Logo}
          />
        </Stack>
      </Link>
      <Stack
        direction="row"
        spacing={2}
        sx={{ pr: 2, justifyContent: "center", alignItems: "center" }}
      >
        {pages.map((page) => (
          <Link key={page} to={`/${page}`} style={{ textDecoration: 'none', color: 'black' }}>
            <Button sx={{ ...buttonTheme }} >
              {page.split("-").join(" ")}
            </Button>
          </Link>
        ))}
        {token ?
          <Link to={'/banking'} style={{ textDecoration: 'none', color: 'black' }}>
            <Button className='button-name' >
              Banking
            </Button>
          </Link> :
          <Link to={'/sign-up'} style={{ textDecoration: 'none', color: 'black' }}>
            <Button className='button-name' >
              Sign Up
            </Button>
          </Link>
        }
        {token ?
          <Button className='button-name' onClick={logout}>
            Logout
          </Button> :
          <Link to={'/login'} style={{ textDecoration: 'none', color: 'black' }}>
            {/* <Button sx={{ ...buttonTheme }} > */}
            <Button className='button-name' >
              Login
            </Button>
          </Link>
        }
      </Stack>
    </Stack>
  );
}

export default Navbar;