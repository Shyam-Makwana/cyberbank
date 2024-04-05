import { useState, useEffect, useCallback } from "react";
import { Box } from "@mui/material";
import dayjs from "dayjs";
import axiosInstance from "../../../api/axios";
import Table from "./Table";
import { notifySuccess, notifyError } from "../../../components/common/toast/ToastFunc";

const UserList = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reFetch, setReFetch] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [userType, setUserType] = useState("All");

  const formatData = useCallback((data) => {
    const formattedData = data?.map(item => {
      return {
        ...item,
        role: item?.role.charAt(0).toUpperCase() + item?.role.slice(1).toLowerCase(),
        dob: dayjs(item?.dob).format('MM/DD/YYYY'),
      };
    });
    setData(formattedData);
  }, []);

  const deleteUser = useCallback(async (id) => {
    setActionLoading(true);
    try {
      console.log(id);
      await axiosInstance.post('/customer/account-summary/delete-user', { user_id: id });
      notifySuccess("User deleted successfully!");
      setReFetch(!reFetch);
    } catch (error) {
      console.error(error);
      notifyError("Something went wrong!")
    }
    setActionLoading(false);
  }, [reFetch]);

  useEffect(() => {
    const getData = async () => {
      setData([]);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reFetch, userType]);

  return (
    <Box my={5}>
      <Table
        data={data}
        loading={loading}
        actionLoading={actionLoading}
        setReFetch={setReFetch}
        deleteUser={deleteUser}
        userType={userType}
        setUserType={setUserType}
      />
    </Box>
  );
};

export default UserList;
