import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import { AddCard } from '@mui/icons-material';

function Current() {
  return (
    <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" minHeight="200px">
      <Typography variant="body1" sx={{ mb: 2 }}>
        There is no current account associated with this account.
      </Typography>
      <Button variant="contained" startIcon={<AddCard />}>Open Current Account</Button>
    </Box>
  );
}

export default Current;