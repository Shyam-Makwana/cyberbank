import { useState, useRef, useMemo } from 'react';
import useAuth from '../../../hooks/useAuth';
import axios from "axios";
import { Box, Stack, Typography, TextField } from '@mui/material';
import { Send } from '@mui/icons-material';
import LoadingButton from '@mui/lab/LoadingButton';
import ReCAPTCHA from "react-google-recaptcha";
import { useNavigate } from "react-router-dom";
import { useTheme } from '@mui/material/styles';
import { notifySuccess } from "../../../components/common/toast/ToastFunc";

const Login = () => {
    const { login } = useAuth();

    const theme = useTheme();

    const [errorMessage, setErrorMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const captchaRef = useRef(null);
    const navigate = useNavigate();

    const buttonTheme = useMemo(() => {
        return {
            my: 3, color: 'white', backgroundColor: theme.mainColor, fontSize: 18, fontWeight: "bold", borderRadius: 2,
            '&:hover': {
                backgroundColor: '#b30000', color: 'white', fontSize: 18, fontWeight: "bold", borderRadius: 2
            },
        }
    }, [theme.mainColor]);

    const handleSubmit = async () => {
        setLoading(true);
        setErrorMessage("");
        const token = captchaRef.current.getValue();
        captchaRef.current.reset();

        try {
            const response = await axios.post(
                `${process.env.REACT_APP_BASE_API_URL}/auth/login`, { token: token }
            );

            if (response.data.success) {
                notifySuccess("Login Successful!");
                login("Token12345", response.data.role, response.data.name);
                navigate("/banking");
            } else {
                setErrorMessage("Login failed");
            }
        } catch (error) {
            console.error(error);
            setErrorMessage("Login failed");
        }
        setLoading(false);
    }


    return (
        <Box
            display="flex"
            justifyContent="center"
            alignItems="center"
            minHeight="calc(99vh - 115px)"
        >
            <Box
                sx={{
                    width: '100%',
                    maxWidth: 360,
                    p: 2,
                    boxShadow: 3,
                    borderRadius: 2,
                    textAlign: 'center',
                }}
            >
                <Typography variant="h4" component="h1" color={theme.mainColor} pb={2}>
                    Login
                </Typography>
                <Stack spacing={2} alignItems="center">
                    <TextField
                        id="name"
                        label="Name"
                        variant="outlined"
                    />
                    <Box
                        sx={{ display: "flex", justifyContent: 'center', width: '100%' }}
                    >
                        <ReCAPTCHA
                            sitekey={process.env.REACT_APP_SITE_KEY}
                            ref={captchaRef}
                        // onChange={onChange}
                        />
                    </Box>
                    {errorMessage && <Typography variant="h6" component="h1" color="red" pb={2}>
                        {errorMessage}
                    </Typography>}
                    <LoadingButton
                        onClick={handleSubmit}
                        loading={loading}
                        loadingPosition="start"
                        startIcon={<Send />}
                        variant="contained"
                        disabled={loading}
                        sx={{ ...buttonTheme }}
                    >
                        <span>Login</span>
                    </LoadingButton>
                </Stack>
            </Box>
        </Box>
    );
}

export default Login;
