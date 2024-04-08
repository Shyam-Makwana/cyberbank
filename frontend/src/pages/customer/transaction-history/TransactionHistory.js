import { useState, useEffect, useCallback } from "react";
import { Box, Typography } from "@mui/material";
import { useTheme } from '@mui/material/styles';
import axiosInstance from '../../../api/axios';
import dayjs from 'dayjs';
import Table from "./Table";
import { notifyError } from "../../../components/common/toast/ToastFunc";

const TransactionHistory = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reFetch, setReFetch] = useState(false);

  const theme = useTheme();

  const formatData = useCallback((data) => {
    const formattedData = data?.map(item => {
      return {
        ...item,
        id: item.id.replace(/-/g, ''),
        from_acc: item.from_acc.replace(/-/g, ''),
        to_acc: item.to_acc.replace(/-/g, ''),
        amount: `$ ${item.amount}`,
        created_at: dayjs(item.created_at).format('MM/DD/YYYY HH:mm:ss'), // Formatting date with dayjs
        status: item?.status.charAt(0).toUpperCase() + item?.status.slice(1).toLowerCase(),
        type: item?.type.charAt(0) + item?.type.slice(1).toLowerCase() // Capitalizing the first letter
      };
    });
    setData(formattedData);
  }, []);

  useEffect(() => {
    const getData = async () => {
      setData([]);
      setLoading(true);
      try {
        const response = await axiosInstance.get('/transaction/get-all');
        formatData(response.data);
      } catch (error) {
        console.error(error);
        notifyError("Something went wrong!");
      }
      setLoading(false);
    };
    getData();
  }, [formatData, reFetch]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", mt: 3 }}>
      <Typography variant="h5" sx={{ mb: 2, color: theme.mainColor }}>Transaction History</Typography>
      <Table
        data={data}
        setData={setData}
        loading={loading}
        setReFetch={setReFetch}
      />
    </Box>
  );
};

export default TransactionHistory;
