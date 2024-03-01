import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Box, Card, Typography, Button, Grid, FormControl, InputLabel, TextField, Select, MenuItem, IconButton } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import useAuth from '../../../hooks/useAuth';
import axios from "axios";
import { Close, AttachMoney } from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';
import { notifySuccess, notifyError } from "../../../components/common/toast/ToastFunc";
import Loading from '../../../components/common/loading/Loading';

const DUMMY_DATA = {
  "checking": {
    "account_no": 2707199912,
    "account_balance": 453,
  },
  "savings": {
    "account_no": 2707199924,
    "account_balance": 4330,
  },
};

const DebitCredit = () => {

  const { token } = useAuth();

  const [accountType, setAccountType] = useState('checking');
  const [transactionType, setTransactionType] = useState('debit');
  const [amount, setAmount] = useState(0);
  const [memo, setMemo] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [transferLoading, setTransferLoading] = useState(false);
  const [reFetch, setReFetch] = useState(false);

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
    setAccountType('checking');
    setTransactionType('debit');
    setAmount(0);
    setMemo('');
  };

  const handleAmountChange = (event) => {
    const newAmount = event.target.value.replace(/^0+/, '') || '0'; // Remove leading zeros
    setAmount(newAmount);
  };

  const currentBalance = useMemo(() => {
    if (data) { // Check if data is not null
      return parseFloat(data[accountType].account_balance);
    }
    return 0;
  }, [accountType, data]);

  const updatedBalance = useMemo(() => {
    if (!data) return 0;
    if (transactionType === 'debit') {
      return currentBalance - parseFloat(amount);
    } else {
      return currentBalance + parseFloat(amount);
    }
  }, [amount, currentBalance, data, transactionType]);

  const isTransactionValid = transactionType === 'debit' ? (parseFloat(amount) <= parseFloat(currentBalance) && parseFloat(amount) > 0) : parseFloat(amount) > 0;

  const debitCreditFunds = useCallback(async () => {
    setTransferLoading(true);
    try {
      // Simulate API call
      await axios.post(`${process.env.REACT_APP_BASE_API_URL}/transaction/create-transaction`,
        {
          "from_acc": data[accountType]["account_no"],
          "to_acc": data[accountType]["account_no"],
          "amount": parseFloat(amount),
          "type": transactionType.toUpperCase()
        }
      );
      notifySuccess("Transaction in review. Please wait for approval.");
      handleCancelClick(); // Reset form after submission
      setReFetch(!reFetch);
    } catch (error) {
      console.error(error);
      notifyError("Failed to process the transaction.");
    }
    setTransferLoading(false);
  }, [data, accountType, amount, transactionType, reFetch]);

  const formatData = useCallback((inputData) => {

    const convertedData = {
      "checking": {
        "account_no": null,
        "account_balance": null,
      },
      "savings": {
        "account_no": null,
        "account_balance": null,
      }
    };

    inputData[0].forEach(account => {
      if (account.type === "CHECKING") {
        convertedData.checking.account_balance = account.balance;
        convertedData.checking.account_no = account.id;
      } else if (account.type === "SAVINGS") {
        convertedData.savings.account_balance = account.balance;
        convertedData.savings.account_no = account.id;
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
      {loading && <Box mt={5}><Loading /></Box>}
      {data &&
        <Card sx={{ p: 3, mt: 5, borderRadius: "7px", maxWidth: 350, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Typography align="center" variant="h5" sx={{ mb: 3 }}>Debit or Credit Funds</Typography>
          <Grid container spacing={2}>
            {/* Account Type Selection */}
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Account Type</InputLabel>
                <Select
                  value={accountType}
                  onChange={(e) => setAccountType(e.target.value)}
                  label="Account Type"
                >
                  {Object.keys(DUMMY_DATA).map((type) => (
                    <MenuItem key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</MenuItem>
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
                value={amount}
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
            <Button onClick={() => setAmount('0')} startIcon={<Close />} sx={{ mr: 1, color: theme.mainColor }}>Cancel</Button>
            <LoadingButton
              variant="contained"
              onClick={() => debitCreditFunds()}
              disabled={!isTransactionValid}
              loading={transferLoading}
              sx={{ ...buttonTheme }}
            >
              {transactionType.charAt(0).toUpperCase() + transactionType.slice(1)}
            </LoadingButton>
          </Box>
        </Card>
      }
    </>
  );
};

export default DebitCredit;