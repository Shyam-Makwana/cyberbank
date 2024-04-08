import { useState, useEffect, useCallback } from "react";
import { Box, Typography } from "@mui/material";
import { useTheme } from '@mui/material/styles';
import axiosInstance from "../../../api/axios";
import dayjs from 'dayjs';
import Table from "./Table";
import { notifySuccess, notifyError } from "../../../components/common/toast/ToastFunc";

const ReviewTXN = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reFetch, setReFetch] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const theme = useTheme();

  const formatData = useCallback((data) => {
    const formattedData = data.map(item => {
      return {
        ...item,
        amount: `$ ${item.amount}`,
        created_at: dayjs(item.created_at).format('MM/DD/YYYY HH:mm:ss'),
        status: item?.status.charAt(0).toUpperCase() + item?.status.slice(1).toLowerCase(),
        type: item?.type.charAt(0).toUpperCase() + item?.type.slice(1).toLowerCase()
      };
    });
    setData(formattedData);
  }, []);

  const approveTransaction = useCallback(async (transaction_id) => {
    setActionLoading(true);
    try {
      await axiosInstance.post('/transaction/approve-transaction', { transaction_id });
      notifySuccess("Transaction approved successfully!");
      setReFetch(!reFetch);
    } catch (error) {
      console.error(error);
      notifyError("Something went wrong!");
    }
    setActionLoading(false);
  }, [reFetch]);

  const rejectTransaction = useCallback(async (transaction_id) => {
    setActionLoading(true);
    try {
      axiosInstance.post('/transaction/reject-transaction', { transaction_id });
      notifySuccess("Transaction Rejected successfully!");
      setReFetch(!reFetch);
    } catch (error) {
      console.error(error);
      notifyError("Something went wrong!");
    }
    setActionLoading(false);
  }, [reFetch]);

  useEffect(() => {
    const getData = async () => {
      setData([]);
      setLoading(true);
      try {
        const response = await axiosInstance.get('/transaction/get-all', {
          params: {
            status: "Review",
            is_payment: "False"
          }
        });
        formatData(response.data);
        setLoading(false);
      } catch (error) {
        console.error(error);
        notifyError("Something went wrong!");
      }
      setLoading(false);
    };
    getData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reFetch]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", mt: 3 }}>
      <Typography variant="h5" sx={{ mb: 2, color: theme.mainColor }}>Review Transaction</Typography>
      <Table
        data={data}
        setData={setData}
        loading={loading}
        actionLoading={actionLoading}
        setReFetch={setReFetch}
        approveTransaction={approveTransaction}
        rejectTransaction={rejectTransaction}
      />
    </Box>
  );
};

export default ReviewTXN;