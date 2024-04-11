import { useState, useEffect, useCallback } from "react";
import { Box, Typography } from "@mui/material";
import { useTheme } from '@mui/material/styles';
import useAuth from '../../../hooks/useAuth';
import axiosInstance from '../../../api/axios';
import dayjs from 'dayjs';
import TransactionTable from "../table/TransactionTable";
import { notifyError, notifySuccess } from "../../../components/common/toast/ToastFunc";

const TransactionRequest = () => {

  const { user } = useAuth();

  const isMerchant = user.role === 'merchant';

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reFetch, setReFetch] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const theme = useTheme();

  const formatData = useCallback((data) => {
    const formattedData = data?.map(item => {
      return {
        ...item,
        id: item.id.replace(/-/g, ''),
        from_acc: item.transaction.from_acc.replace(/-/g, ''),
        to_acc: item.transaction.to_acc.replace(/-/g, ''),
        amount: `$ ${item.transaction.amount}`,
        created_at: dayjs(item.transaction.created_at).format('MM/DD/YYYY HH:mm:ss'), // Formatting date with dayjs
        status: item?.transaction?.status.charAt(0).toUpperCase() + item?.transaction?.status.slice(1).toLowerCase(),
        type: item?.transaction?.type.charAt(0) + item?.transaction?.type.slice(1).toLowerCase() // Capitalizing the first letter
      };
    });
    setData(formattedData);
  }, []);

  const updateTransaction = useCallback(async (id, update_type) => {
    setActionLoading(true);
    try {
      const response = await axiosInstance.post('/transaction/update-collect-request', { id, update_type });
      notifySuccess(response.data?.message);
      setReFetch(!reFetch);
    } catch (error) {
      console.log(error);
      notifyError(error.message || "Something went wrong");;
    } finally {
      setActionLoading(false);
    }
  }, [reFetch, setActionLoading, setReFetch]);

  useEffect(() => {
    const getData = async () => {
      setLoading(true);
      try {
        const response = await axiosInstance.get('/transaction/collect-request');
        formatData(response.data.data);
        console.log(response.data.data);
      } catch (error) {
        notifyError(error.message || "Something went wrong");;
      } finally {
        setLoading(false);
      }
    };
    getData();
  }, [formatData, reFetch]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", my: 3 }}>
      <Typography variant="h5" sx={{ mb: 2, color: theme.mainColor }}>Transaction History</Typography>
      <TransactionTable
        data={data}
        setData={setData}
        loading={loading}
        setReFetch={setReFetch}
        updateTransaction={updateTransaction}
        actionLoading={actionLoading}
        isCustomerTransactionRequest={true}
        isMerchantTransactionRequest={isMerchant}
      />
    </Box>
  );
};

export default TransactionRequest;
