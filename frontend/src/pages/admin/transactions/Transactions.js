import { useState, useEffect, useCallback } from "react";
import { Box } from "@mui/material";
import axios from "axios";
import dayjs from 'dayjs';
import Table from "./Table";
import { notifyError } from "../../../components/common/toast/ToastFunc";

const DUMMY_DATA = [
  {
      "amount": 32.3,
      "created_at": "Fri, 01 Mar 2024 06:10:37 GMT",
      "from_acc": "04e11373-67a5-4ebb-b7b2-eff05e464f29",
      "id": "8a554dd7-2c1c-4edf-a282-786251096b7e",
      "status": "IN_REVIEW",
      "to_acc": "04e11373-67a5-4ebb-b7b2-eff05e464f29",
      "type": "CREDIT"
  }
];

const Transactions = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reFetch, setReFetch] = useState(false);

  const formatData = useCallback((data) => {
    const formattedData = data?.map(item => {
      return {
        amount: `$ ${item.amount}`,
        created_at: dayjs(item.created_at).format('DD/MM/YYYY HH:mm:ss'), // Formatting date with dayjs
        from_acc: item.from_acc,
        id: item.id,
        status: item.status.charAt(0) + item.status.slice(1).toLowerCase(),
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
    <Box mt={5}>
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
