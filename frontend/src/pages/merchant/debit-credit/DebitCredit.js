import React, { useState, useMemo, useCallback } from 'react';
import { Box, Card, Typography, Button, Grid, FormControl, InputLabel, TextField, Select, MenuItem } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import axiosInstance from '../../../api/axios';
import { Close, AttachMoney } from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';
import { notifySuccess, notifyError } from "../../../components/common/toast/ToastFunc";
import OTPDialog from '../../../components/common/otp-input/OTPDialog';

const DebitCredit = () => {

  const [amount, setAmount] = useState(0);
  const [toAcc, setToAcc] = useState('');
  const [transactionType, setTransactionType] = useState('debit');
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
    setTransactionType('debit');
    setMemo('');
  };

  const handleAmountChange = (event) => {
    const newAmount = event.target.value.replace(/^0+/, '') || '0'; // Remove leading zeros
    setAmount(newAmount);
  };

  const debitCreditFunds = useCallback(async () => {
    setTransferLoading(true);
    try {
      await axiosInstance.post('/transaction/create-transaction',
        {
          "from_acc": toAcc,
          "to_acc": toAcc,
          "amount": parseFloat(amount),
          "type": transactionType
        }
      );
      notifySuccess("Transaction in review. Please wait for approval.");
      handleCancelClick();
    } catch (error) {
      console.error(error);
      notifyError("Failed to process the transaction.");
    }
    setTransferLoading(false);
  }, [toAcc, amount, transactionType]);

  return (
    <>
      {showOTPDialog && <OTPDialog onVerified={debitCreditFunds} showOTPDialog={showOTPDialog} setShowOTPDialog={setShowOTPDialog} otpSource={"Transaction"} />}
      <Card sx={{ p: 3, mt: 5, borderRadius: "7px", maxWidth: 350, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Typography align="center" variant="h5" sx={{ mb: 3 }}>Debit or Credit Funds</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <FormControl fullWidth>
              <InputLabel>Transaction Type</InputLabel>
              <Select
                value={transactionType}
                onChange={(e) => setTransactionType(e.target.value)}
                label="Transaction Type"
              >
                <MenuItem value="debit">Debit</MenuItem>
                <MenuItem value="credit">Credit</MenuItem>
              </Select>
            </FormControl>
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
              disabled={!toAcc}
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
            {transactionType.charAt(0).toUpperCase() + transactionType.slice(1)}
          </LoadingButton>
        </Box>
      </Card >
    </>
  );
};

export default DebitCredit;