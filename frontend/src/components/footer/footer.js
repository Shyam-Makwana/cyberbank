import React from 'react';
import { Box, Paper, Container } from '@mui/material';

const Footer = () => {

    return (
        <Paper
            sx={{
                // borderColor: "red",
                borderBottom: "white",
                // marginTop: '-2px',
                height: "30px",
                // position: 'sticky',
                bottom: 0,
                // width: '100%'
            }}
            component="footer"
            square
            variant="outlined"
        >
            <Container maxWidth="lg">
                <Box
                    sx={{
                        display: "flex",
                        flexGrow: 1,
                        justifyContent: "center",
                        alignContent: "center",
                        alignItems: "center",
                        mt: -0.90
                    }}
                >
                    <h4>Copyright © 2024. CyberBank Limited</h4>
                </Box>
            </Container>
        </Paper>
    );
}

export default Footer;