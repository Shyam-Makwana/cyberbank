import { useState, useRef, useMemo, useCallback } from 'react';
import useAuth from '../../../hooks/useAuth';
import axiosInstance from '../../../api/axios';
import { Link } from 'react-router-dom';
import { Box, Typography, TextField, Grid, IconButton, InputAdornment } from '@mui/material';
import { Visibility, VisibilityOff, Login as LoginIcon } from '@mui/icons-material';
import LoadingButton from '@mui/lab/LoadingButton';
import ReCAPTCHA from "react-google-recaptcha";
import { useTheme } from '@mui/material/styles';
import { notifyError } from "../../../components/common/toast/ToastFunc";
import LoginImage from "../../../assests/images/login.png";
// import OTPDialog from '../../../components/common/otp-input/OTPDialog';

const Login = () => {

    const { login } = useAuth();

    const theme = useTheme();

    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        user_id: '',
        password: '',
        show_password: false,
    });
    // const [showOTPDialog, setShowOTPDialog] = useState(false);

    const captchaRef = useRef(null);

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

    const textFieldTheme = useMemo(() => ({
        '& label.Mui-focused': {
            color: theme.mainColor,
        },
        '& .MuiOutlinedInput-root': {
            '& fieldset': {
                borderColor: 'grey',
                borderRadius: '7px',
            },
            '&:hover fieldset': {
                borderColor: theme.mainColor,
            },
            '&.Mui-focused fieldset': {
                border: '1px solid #990000',
            },
        },
    }), [theme.mainColor]);

    const handleSubmit = useCallback(async () => {
        setLoading(true);
        // setErrorMessage("");
        // const captchaToken = captchaRef.current.getValue();
        captchaRef.current.reset();

        try {
            const response = await axiosInstance.post('/auth/login', {
                user_id: formData["user_id"], password: formData["password"]
            });

            if (response.data.success) {
                login(response.data?.access_token);
            } else {
                notifyError("Login failed");
            }
        } catch (error) {
            // console.error(error);
            // setErrorMessage("Login failed");
            notifyError("Login failed");
        }
        setLoading(false);
    }, [formData, login]);

    return (
        <>

            {/* {showOTPDialog && <OTPDialog onVerified={handleSubmit} showOTPDialog={showOTPDialog} setShowOTPDialog={setShowOTPDialog} userId={formData.user_id} otpSource={"Login"} />} */}
            <Grid container spacing={2} sx={{ alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 65px)' }}>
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
                        <Typography gutterBottom sx={{ fontSize: "35px", color: "#990000", fontWeight: "bold" }}>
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
                            <Typography variant="h5" sx={{ color: theme.mainColor, fontWeight: "500" }}>
                                Access your account instantly.
                            </Typography>
                        </Grid>
                        <Grid container spacing={2}>
                            <Grid item xs={12}>
                                <TextField
                                    fullWidth
                                    label="User ID"
                                    variant="outlined"
                                    name="user_id"
                                    value={formData.user_id}
                                    onChange={handleInputChange}
                                    sx={{
                                        ...textFieldTheme
                                    }}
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
                                    sx={{
                                        ...textFieldTheme
                                    }}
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
                                    onClick={() => handleSubmit()}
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
                                <Link to="#" style={{ textDecoration: 'none', color: theme.mainColor }}>
                                    <Typography sx={{ fontSize: "18px", fontWeight: "500" }}>
                                        Forgot password?
                                    </Typography>
                                </Link>
                            </Grid>
                            <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', mt: -1 }}>
                                <Link to="/sign-up" style={{ textDecoration: 'none', color: theme.mainColor }}>
                                    <Typography sx={{ fontSize: "18px", fontWeight: "500" }}>
                                        Not a Customer? Sign Up
                                    </Typography>
                                </Link>
                            </Grid>
                        </Grid>
                    </Box>
                </Grid>
            </Grid>
        </>
    );
};

export default Login;
