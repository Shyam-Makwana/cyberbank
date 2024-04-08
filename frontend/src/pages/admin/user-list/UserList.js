import { useState, useEffect, useCallback } from "react";
import { Box, Typography } from "@mui/material";
import { useTheme } from '@mui/material/styles';
import dayjs from "dayjs";
import axiosInstance from "../../../api/axios";
import Table from "../table/Table";
import { notifyError } from "../../../components/common/toast/ToastFunc";

const UserList = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reFetch, setReFetch] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [userType, setUserType] = useState("All");

  const theme = useTheme();

  const formatData = useCallback((data) => {
    const formattedData = data?.map(item => {
      return {
        ...item,
        id: item?.id.replace(/-/g, ""),
        role: item?.role.charAt(0).toUpperCase() + item?.role.slice(1).toLowerCase(),
        dob: dayjs(item?.dob).format('MM/DD/YYYY'),
      };
    });
    setData(formattedData);
  }, []);

  useEffect(() => {
    const getData = async () => {
      setLoading(true);
      try {
        const response = await axiosInstance.get('/customer/user-info/get-all', {
          params: {
            type: userType
          }
        });
        formatData(response.data);
      } catch (error) {
        console.error(error);
        notifyError("Something went wrong!");
      }
      setLoading(false);
    };
    getData();
  }, [formatData, reFetch, userType]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", mt: 3 }}>
      <Typography variant="h5" sx={{ mb: 2, color: theme.mainColor }}>User List</Typography>
      <Table
        data={data}
        loading={loading}
        actionLoading={actionLoading}
        setActionLoading={setActionLoading}
        reFetch={reFetch}
        setReFetch={setReFetch}
        userType={userType}
        setUserType={setUserType}
      />
    </Box>
  );
};

export default UserList;
