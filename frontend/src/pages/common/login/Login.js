import React, { useState, useRef } from 'react';
import axios from "axios";
import { Box, Stack, Typography, TextField } from '@mui/material';
import { Send } from '@mui/icons-material';
import LoadingButton from '@mui/lab/LoadingButton';
import ReCAPTCHA from "react-google-recaptcha";
import { useNavigate } from "react-router-dom";

const Login = (props) => {
    const { setIsLoggedIn, setUserType } = props;

    const [errorMessage, setErrorMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const captchaRef = useRef(null);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        setLoading(true);
        setErrorMessage("");
        const token = captchaRef.current.getValue();
        captchaRef.current.reset();

        try {
            const response = await axios.post(
                `${process.env.REACT_APP_BASE_API_URL}/auth/login`, { token: token }
            );
            console.log(response.data);

            if (response.data.success) {
                setUserType("customer");
                setIsLoggedIn(true);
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
                <Typography variant="h4" component="h1" color="primary" pb={2}>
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
                        color="primary"
                        onClick={handleSubmit}
                        loading={loading}
                        loadingPosition="start"
                        startIcon={<Send />}
                        variant="contained"
                        disabled={loading}
                    >
                        <span>Login</span>
                    </LoadingButton>
                </Stack>
            </Box>
        </Box>
    );
}

export default Login;
