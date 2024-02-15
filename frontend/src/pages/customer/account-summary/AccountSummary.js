import React, { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import axios from "axios";
import AccountList from './AccountList';
import AccountAccessList from './AccountAccessList';
import Loading from '../../../components/common/loading/Loading';

const AccountSummary = () => {

  // const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const getData = async (e) => {
      setLoading(true);
      try {
        await axios.get(`${process.env.REACT_APP_BASE_API_URL}/customer/get_data`);
        // setData(response.data.data);
      } catch (error) {
        console.error(error);
      }
      setLoading(false);
    }
    getData();
  }, [])

  return (
    <>
      {loading ?
        <Box sx={{ display: "flex", justifyContent: "center", p: 5 }}>
          <Loading />
        </Box>
        :
        <Box sx={{ display: "flex", justifyContent: "center", flexDirection: "column", alignItems: "center", p: 3, m: -3, minHeight: "calc(100vh - 65px)", backgroundColor: "#EFEFEF" }}>
          <AccountList />
          <AccountAccessList />
        </Box>
      }
    </>
  );
}

export default AccountSummary;