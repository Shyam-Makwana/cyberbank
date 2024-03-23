import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Box, Card, Typography, Button, Grid, FormControl, InputLabel, TextField, Select, MenuItem } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import useAuth from '../../../hooks/useAuth';
import axios from "axios";
import { Close, AttachMoney } from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';
import { notifySuccess, notifyError } from "../../../components/common/toast/ToastFunc";
import Loading from '../../../components/common/loading/Loading';
import OTPDialog from '../../../components/common/otp-input/OTPDialog';

const DebitCredit = () => {

  const { token } = useAuth();

  const [account, setAccount] = useState({ type: '', no: '', amount: 0 });
  const [transactionType, setTransactionType] = useState('debit');
  const [memo, setMemo] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [transferLoading, setTransferLoading] = useState(false);
  const [reFetch, setReFetch] = useState(false);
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
    setAccount({ type: '', no: '', amount: 0 });
    setTransactionType('debit');
    setMemo('');
  };

  const handleAmountChange = (event) => {
    const newAmount = event.target.value.replace(/^0+/, '') || '0'; // Remove leading zeros
    setAccount(prev => ({
      ...prev,
      amount: newAmount
    }));
  };

  const currentBalance = useMemo(() => {
    if (data && account["type"] && account["no"]) {
      const matchedAccount = data[account["type"]].find(acc => acc.account_no === account["no"]);
      return matchedAccount ? parseFloat(matchedAccount.account_balance) : 0;
    }
    return 0;
  }, [account, data]);

  const updatedBalance = useMemo(() => {
    if (!data) return 0;
    if (transactionType === 'debit') {
      return currentBalance - parseFloat(account["amount"]);
    } else {
      return currentBalance + parseFloat(account["amount"]);
    }
  }, [account, currentBalance, data, transactionType]);

  const isTransactionValid = transactionType === 'debit' ? (parseFloat(account["amount"]) <= parseFloat(currentBalance) && parseFloat(account["amount"]) > 0) : parseFloat(account["amount"]) > 0;

  const generateOTP = useCallback(async (otp_source) => {
    try {
      const response = await axios.post(`${process.env.REACT_APP_BASE_API_URL}/auth/generate-otp`,
        {
          "user_id": "dbe01a0d28244883ad1e7927a25e34f1",
          "otp_source": otp_source,
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      if (response.data.success) {
        notifySuccess(response.data.success);
        setShowOTPDialog(true);
      }
    } catch (error) {
      console.error(error);
      notifyError(error.response.data.error);
    }
  }, [token]);

  const debitCreditFunds = useCallback(async () => {
    setTransferLoading(true);
    try {
      await axios.post(`${process.env.REACT_APP_BASE_API_URL}/transaction/create-transaction`,
        {
          "from_acc": account["no"],
          "to_acc": account["no"],
          "amount": parseFloat(account["amount"]),
          "type": transactionType.toUpperCase()
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      notifySuccess("Transaction in review. Please wait for approval.");
      handleCancelClick();
      setReFetch(!reFetch);
    } catch (error) {
      console.error(error);
      notifyError("Failed to process the transaction.");
    }
    setTransferLoading(false);
  }, [account, transactionType, token, reFetch]);

  const formatData = useCallback((inputData) => {
    const convertedData = {
      Checking: [],
      Savings: []
    };
    inputData[0].forEach(account => {
      if (account.type === "CHECKING") {
        convertedData.Checking.push({
          account_no: account.id,
          account_balance: account.balance,
        });
      } else if (account.type === "SAVINGS") {
        convertedData.Savings.push({
          account_no: account.id,
          account_balance: account.balance,
        });
      }
    });

    setData(convertedData);
  }, []);

  useEffect(() => {
    const getData = async () => {
      setLoading(true);
      setData(null);
      try {
        const response = await axios.get(`${process.env.REACT_APP_BASE_API_URL}/customer/account-summary/get-data`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        formatData(response.data.data);
      } catch (error) {
        console.error(error);
      }
      setLoading(false);
    }
    getData();
  }, [formatData, reFetch, token]);

  return (
    <>
      {showOTPDialog && <OTPDialog onVerified={debitCreditFunds} showOTPDialog={showOTPDialog} setShowOTPDialog={setShowOTPDialog} otpSource={"DebitCredit"} />}
      {loading && <Box mt={5}><Loading /></Box>}
      {data &&
        <Card sx={{ p: 3, mt: 5, borderRadius: "7px", maxWidth: 350, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Typography align="center" variant="h5" sx={{ mb: 3 }}>Debit or Credit Funds</Typography>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Account Type</InputLabel>
                <Select
                  value={account.type}
                  onChange={(e) => setAccount({
                    "type": e.target.value,
                    "no": '',
                    "amount": 0
                  })}
                  label="Account Type"
                >
                  {data['Checking'].length > 0 && <MenuItem value={"Checking"}>Checking</MenuItem>}
                  {data['Savings'].length > 0 && <MenuItem value={"Savings"}>Savings</MenuItem>}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Account</InputLabel>
                <Select
                  value={account.no}
                  onChange={(e) => setAccount((prev) => ({
                    ...prev,
                    "no": e.target.value,
                    "amount": 0
                  }))}
                  label="Account"
                >
                  {account["type"] && data[account["type"]].map((account) => (
                    <MenuItem key={account["account_no"]} value={account["account_no"]}>{account["account_no"]}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} my={1}>
              <Typography>Current Balance: $ {parseFloat(currentBalance).toFixed(2)}</Typography>
            </Grid>
            {/* Transaction Type Selection */}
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
            {/* Amount Input */}
            <Grid item xs={12}>
              <TextField
                label="Amount"
                type="number" // Keep as text to manage input format
                InputProps={{
                  startAdornment: <AttachMoney />,
                }}
                fullWidth
                disabled={!account["no"]}
                value={account["amount"]}
                onChange={handleAmountChange}
              />
            </Grid>
            <Grid item xs={12} my={1}>
              <Typography>Updated Balance: $ {updatedBalance}</Typography>
            </Grid>
            {/* Memo Field */}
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
              onClick={() => generateOTP("DebitCredit")}
              disabled={!isTransactionValid}
              loading={transferLoading}
              sx={{ ...buttonTheme }}
            >
              {transactionType.charAt(0).toUpperCase() + transactionType.slice(1)}
            </LoadingButton>
          </Box>
        </Card >
      }
    </>
  );
};

export default DebitCredit;