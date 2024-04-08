import { useState, useEffect, useCallback } from "react";
import { Box, Typography } from "@mui/material";
import { useTheme } from '@mui/material/styles';
import axiosInstance from "../../../api/axios";
import dayjs from 'dayjs';
import Table from "./Table";
import { notifyError } from "../../../components/common/toast/ToastFunc";

const Payments = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reFetch, setReFetch] = useState(false);
  const [transactionType, setTransactionType] = useState("All");

  const theme = useTheme();

  const formatData = useCallback((data) => {
    const formattedData = data.map(item => {
      return {
        ...item,
        bank_acc: "Bank Acc",
        amount: `$ ${item.amount}`,
        created_at: dayjs(item.created_at).format('MM/DD/YYYY HH:mm:ss'),
        status: item?.status.charAt(0).toUpperCase() + item?.status.slice(1).toLowerCase(),
        type: item?.type.charAt(0).toUpperCase() + item?.type.slice(1).toLowerCase()
      };
    });
    setData(formattedData);
  }, []);

  useEffect(() => {
    const getData = async () => {
      setData([]);
      setLoading(true);
      try {
        const response = await axiosInstance.get('/transaction/get-all', {
          params: {
            status: transactionType,
            is_payment: "True"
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
  }, [reFetch, transactionType]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", mt: 3 }}>
      <Typography variant="h5" sx={{ mb: 2, color: theme.mainColor }}>Payments</Typography>
      <Table
        data={data}
        setData={setData}
        loading={loading}
        setReFetch={setReFetch}
        transactionType={transactionType}
        setTransactionType={setTransactionType}
      />
    </Box>
  );
};

export default Payments;
