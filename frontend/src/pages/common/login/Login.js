import { useState, useRef, useMemo } from 'react';
import useAuth from '../../../hooks/useAuth';
import axios from "axios";
import { Box, Typography, TextField, Grid, Link, IconButton, InputAdornment } from '@mui/material';
import { Visibility, VisibilityOff, Login as LoginIcon} from '@mui/icons-material';
import LoadingButton from '@mui/lab/LoadingButton';
import ReCAPTCHA from "react-google-recaptcha";
import { useNavigate } from "react-router-dom";
import { useTheme } from '@mui/material/styles';
import { notifyError, notifySuccess } from "../../../components/common/toast/ToastFunc";
import LoginImage from "../../../assests/images/login.png";

const Login = () => {

    const { login } = useAuth();

    const theme = useTheme();

    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        customer_id: '',
        password: '',
        show_password: false,
    });

    const captchaRef = useRef(null);
    const navigate = useNavigate();

    const handleInputChange = (event) => {
        const { name, value } = event.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleMouseDownPassword = (event) => {
        event.preventDefault();
    };

    const buttonTheme = useMemo(() => ({
        color: 'white',
        backgroundColor: theme.mainColor,
        fontSize: "18px",
        fontWeight: 'bold',
        borderRadius: "7px",
        height: "45px",
        '&:hover': {
          backgroundColor: '#b30000',
          color: 'white',
          fontSize: "18px",
          fontWeight: 'bold',
          borderRadius: "7px",
        },
      }), [theme.mainColor]);

    const handleSubmit = async () => {
        setLoading(true);
        // setErrorMessage("");
        const captchaToken = captchaRef.current.getValue();
        captchaRef.current.reset();

        try {
            const response = await axios.post(
                `${process.env.REACT_APP_BASE_API_URL}/auth/login`, { captchaToken }
            );

            if (response.data.success) {
                notifySuccess("Login Successful!");
                login("Token12345", response.data.role, response.data.name);
                navigate("/banking");
            } else {
                notifyError("Login failed");
            }
        } catch (error) {
            // console.error(error);
            // setErrorMessage("Login failed");
            notifyError("Login failed");
        }
        setLoading(false);
    }

    return (
        <Grid container spacing={2} sx={{ alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
            <Grid item xs={12} md={4} lg={4}>
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: "100%",
                        height: "100%",
                        mt: "65px",
                        m: 2
                    }}>
                    <Typography gutterBottom sx={{ fontSize: "32px", color: "#990000" }}>
                        Hi, Welcome Back
                    </Typography>
                    <Box
                        component="img"
                        sx={{
                            height: 350,
                            width: 470,
                            mt: 3
                        }}
                        alt="Login Image"
                        src={LoginImage} // Update this path with the actual image path
                    />
                </Box>
            </Grid>

            <Grid item xs={12} md={8} lg={8}
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}>
                <Box
                    component="form"
                    noValidate
                    autoComplete="off"
                    sx={{
                        maxWidth: 400,
                        p: 2,
                    }}
                >
                    <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', mb: 3 }}>
                        <Typography variant="h5" sx={{ color: theme.mainColor }}>
                            Access your account instantly.
                        </Typography>
                    </Grid>
                    <Grid container spacing={2}>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Customer Id"
                                variant="outlined"
                                name="customer_id"
                                value={formData.customer_id}
                                onChange={handleInputChange}
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                type={formData.show_password ? 'text' : 'password'}
                                label="Password"
                                variant="outlined"
                                name="password"
                                value={formData.password}
                                onChange={handleInputChange}
                                InputProps={{
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton
                                                aria-label="toggle password visibility"
                                                onClick={() => setFormData(prev => ({ ...prev, show_password: !prev.show_password }))}
                                                onMouseDown={handleMouseDownPassword}
                                            >
                                                {formData.show_password ? <VisibilityOff /> : <Visibility />}
                                            </IconButton>
                                        </InputAdornment>
                                    ),
                                }}
                            />
                        </Grid>
                        <Grid item xs={12} display="flex" justifyContent="center">
                            <ReCAPTCHA
                                sitekey={process.env.REACT_APP_SITE_KEY}
                                ref={captchaRef}
                            />
                        </Grid>
                        <Grid item xs={12}>
                            <LoadingButton
                                onClick={handleSubmit}
                                loading={loading}
                                loadingPosition="start"
                                startIcon={<LoginIcon />}
                                variant="contained"
                                sx={{ ...buttonTheme }}
                                fullWidth
                            >
                                Login
                            </LoadingButton>
                        </Grid>
                        <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                            <Link href="/login" sx={{ textDecoration: 'none', color: theme.mainColor }}>
                                <Typography variant="h6">
                                    Forgot password?
                                </Typography>
                            </Link>
                        </Grid>
                    </Grid>
                </Box>
            </Grid>
        </Grid>
    );
};

export default Login;
