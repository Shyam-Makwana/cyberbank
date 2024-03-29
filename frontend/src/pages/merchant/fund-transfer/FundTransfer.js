import React, { useState, useMemo, useCallback } from 'react';
import { Box, Card, Typography, Button, Grid, TextField } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import axiosInstance from '../../../api/axios';
import { Close, AttachMoney } from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';
import { notifySuccess, notifyError } from "../../../components/common/toast/ToastFunc";
import OTPDialog from '../../../components/common/otp-input/OTPDialog';

const FundTransfer = () => {

  const [amount, setAmount] = useState(0);
  const [fromAcc, setFromAcc] = useState('');
  const [toAcc, setToAcc] = useState('');
  const [memo, setMemo] = useState('');
  const [transferLoading, setTransferLoading] = useState(false);
  const [showOTPDialog, setShowOTPDialog] = useState(false);

  const theme = useTheme();

  const buttonTheme = useMemo(() => {
    return {
      color: 'white', backgroundColor: theme.mainColor, fontSize: 15, fontWeight: "bold", borderRadius: 2,
      '&:hover': {
        backgroundColor: '#b30000', color: 'white', fontSize: 15, fontWeight: "bold", borderRadius: 2
      },
    }
  }, [theme.mainColor]);

  const handleCancelClick = () => {
    setAmount(0);
    setFromAcc('');
    setToAcc('');
    setMemo('');
  };

  const handleAmountChange = (event) => {
    const newAmount = event.target.value.replace(/^0+/, '') || '0';
    setAmount(newAmount);
  };

  const transferFunds = useCallback(async () => {
    setTransferLoading(true);
    try {
      await axiosInstance.post('/transaction/create-transaction',
        {
          "from_acc": fromAcc,
          "to_acc": toAcc,
          "amount": parseFloat(amount),
          "type": "Internal"
        }
      );
      notifySuccess("Transaction in review. Please wait for approval.");
      handleCancelClick();
    } catch (error) {
      console.error(error);
      notifyError("Failed to process the transaction.");
    }
    setTransferLoading(false);
  }, [amount, fromAcc, toAcc]);

  return (
    <>
      {showOTPDialog && <OTPDialog onVerified={transferFunds} showOTPDialog={showOTPDialog} setShowOTPDialog={setShowOTPDialog} otpSource={"Transaction"} />}
      <Card sx={{ p: 3, mt: 5, borderRadius: "7px", maxWidth: 350, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Typography align="center" variant="h5" sx={{ mb: 3 }}>Fund Transfer</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="From Account"
              variant="outlined"
              name="from_acc"
              value={fromAcc}
              onChange={(event) => setFromAcc(event.target.value)}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="To Account"
              variant="outlined"
              name="to_acc"
              value={toAcc}
              onChange={(event) => setToAcc(event.target.value)}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              label="Amount"
              type="number"
              InputProps={{
                startAdornment: <AttachMoney />,
              }}
              fullWidth
              disabled={!fromAcc || !toAcc}
              value={amount}
              onChange={handleAmountChange}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              label="Memo"
              fullWidth
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
          </Grid>
        </Grid>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2, width: '100%' }}>
          <Button onClick={() => handleCancelClick()} startIcon={<Close />} sx={{ mr: 1, color: theme.mainColor }}>Cancel</Button>
          <LoadingButton
            variant="contained"
            onClick={() => setShowOTPDialog(true)}
            disabled={!(parseFloat(amount) > 0)}
            loading={transferLoading}
            sx={{ ...buttonTheme }}
          >
            Transfer
          </LoadingButton>
        </Box>
      </Card >
    </>
  );
};

export default FundTransfer;