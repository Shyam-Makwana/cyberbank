import { useState, useEffect } from "react";
import { Box } from "@mui/material";
import axios from "axios";
import Table from "./Table";
import { notifyError } from "../../../components/common/toast/ToastFunc";

const UserList = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reFetch, setReFetch] = useState(false);

  useEffect(() => {
    const getData = async () => {
      setData([]);
      setLoading(true);
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_BASE_API_URL}/customer/user-info/get-all`
        );
        setData(response.data);
        setLoading(false);
      } catch (error) {
        console.error(error);
        notifyError("Something went wrong!");
      }
      setLoading(false);
    };
    getData();
  }, [reFetch]);

  return (
    <Box my={5}>
      <Table
        data={data}
        setData={setData}
        loading={loading}
        setReFetch={setReFetch}
      />
    </Box>
  );
};

export default UserList;
