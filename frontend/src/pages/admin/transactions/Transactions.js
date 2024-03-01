import { useState, useEffect, useCallback } from "react";
import { Box } from "@mui/material";
import axios from "axios";
import dayjs from 'dayjs';
import Table from "./Table";
import { notifyError } from "../../../components/common/toast/ToastFunc";

const Transactions = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reFetch, setReFetch] = useState(false);

  const formatData = useCallback((data) => {
    const formattedData = data?.filter(item => item.status === "IN_REVIEW")?.map(item => {
      const status = item.status.split("_").join(" ").toLowerCase()
      return {
        amount: `$ ${item.amount}`,
        created_at: dayjs(item.created_at).format('DD/MM/YYYY HH:mm:ss'), // Formatting date with dayjs
        from_acc: item.from_acc,
        id: item.id,
        status: status.charAt(0).toUpperCase() + status.slice(1).toLowerCase(),
        to_acc: item.to_acc,
        type: item.type.charAt(0) + item.type.slice(1).toLowerCase() // Capitalizing the first letter
      };
    });
    setData(formattedData);
  }, []);

  useEffect(() => {
    const getData = async () => {
      setData([]);
      setLoading(true);
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_BASE_API_URL}/transaction/get-all`
        );
        console.log(response.data);
        formatData(response.data);
        setLoading(false);
      } catch (error) {
        console.error(error);
        notifyError("Something went wrong!");
      }
      setLoading(false);
    };
    getData();
  }, [formatData, reFetch]);

  return (
    <Box my={5}>
      <Table
        data={data}
        setData={setData}
        loading={loading}
        setLoading={setLoading}
        setReFetch={setReFetch}
      />
    </Box>
  );
};

export default Transactions;
