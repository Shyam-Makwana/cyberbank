import { useMemo } from 'react';
import useAuth from '../../../hooks/useAuth';
import { Link } from 'react-router-dom';
import { Box, Button, Stack } from '@mui/material';
import Logo from "../../../assests/Logo.png";
import { useTheme } from '@mui/material/styles';

const Navbar = () => {

  const { token, logout } = useAuth();
  const theme = useTheme();

  const buttonTheme = useMemo(() => {
    return { my: 3, color: theme.mainColor, fontSize: 18, fontWeight: "bold", borderRadius: 2,
    '&:hover': {
      backgroundColor: theme.mainColor, color: 'white', fontSize: 18, fontWeight: "bold", borderRadius: 2
    },    
  }
  }, [theme.mainColor]);

  const pages = ['home', 'contact', 'about'];

  return (
    <Stack direction="row" spacing={2} position="fixed" sx={{ zIndex: 1100, justifyContent: "space-between", alignItems: "center", backgroundColor: "white", height: "65px", top: 0, width: "100%", boxShadow: 7, borderRadius: "6px" }}>
      <Link to="/" style={{ textDecoration: 'none', color: 'black' }}>
        <Stack direction="row" spacing={2} sx={{ justifyContent: "center", alignItems: "center", pl: 2 }}>
          <Box
            component="img"
            sx={{
              height: 50,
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
            <Button sx={{ ...buttonTheme }} >
              Banking
            </Button>
          </Link> :
          <Link to={'/sign-up'} style={{ textDecoration: 'none', color: 'black' }}>
            <Button sx={{ ...buttonTheme }} >
              Sign Up
            </Button>
          </Link>
        }
        {token ?
          <Button sx={{ ...buttonTheme }}
            onClick={logout}>
            Logout
          </Button> :
          <Link to={'/login'} style={{ textDecoration: 'none', color: 'black' }}>
            <Button sx={{ ...buttonTheme }} >
              Login
            </Button>
          </Link>
        }
      </Stack>
    </Stack>
  );
}

export default Navbar;