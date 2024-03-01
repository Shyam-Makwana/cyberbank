import { useEffect, useState, useCallback } from 'react';
import useAuth from '../../../hooks/useAuth';
import axios from "axios";
import { Box, Card, Tab, Tabs, Typography } from '@mui/material';
import { TabContext, TabPanel } from '@mui/lab';
import { useTheme } from '@mui/material/styles';
import Loading from '../../../components/common/loading/Loading';
import Account from './Account';
import { notifySuccess, notifyError } from "../../../components/common/toast/ToastFunc";

const AccountSummary = () => {

  const { token } = useAuth();

  const [data, setData] = useState(null);
  const [tabValue, setTabValue] = useState('1');
  const [loading, setLoading] = useState(false);
  const [accLoading, setAccLoading] = useState(false);
  const [reFetch, setReFetch] = useState(false);

  const theme = useTheme();

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const formatData = useCallback((inputData) => {
    const holderName = inputData[1].holder_name;

    const convertedData = {
      checking: {
        account_holder: holderName,
        account_no: null,
        routing_no: null,
        account_type: "Checking",
        account_balance: null,
      },
      savings: {
        account_holder: holderName,
        account_no: null,
        routing_no: null,
        account_type: "Savings",
        account_balance: null,
      }
    };

    inputData[0].forEach(account => {
      if (account.type === "CHECKING") {
        convertedData.checking.account_balance = account.balance;
        convertedData.checking.account_no = account.id;
        convertedData.checking.routing_no = "87293733";
      } else if (account.type === "SAVINGS") {
        convertedData.savings.account_balance = account.balance;
        convertedData.savings.account_no = account.id;
        convertedData.savings.routing_no = "87293733";
      }
    });

    setData(convertedData);
  }, []);

  const addAccount = useCallback(async () => {
    setAccLoading(true);
    try {
      const response = await axios.get(`${process.env.REACT_APP_BASE_API_URL}/customer/account-summary/add-account`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(response.data.data);
      notifySuccess("Account added successfully!")
      setReFetch(!reFetch);
    } catch (error) {
      console.error(error);
      notifyError("Something went wrong!")
    }
    setAccLoading(false);
  }, [reFetch, token]);

  const deleteAccount = useCallback(async () => {
    setAccLoading(true);
    try {
      const response = await axios.get(`${process.env.REACT_APP_BASE_API_URL}/customer/account-summary/delete-account`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(response.data.data);
      notifySuccess("Account deleted successfully!")
      setReFetch(!reFetch);
    } catch (error) {
      console.error(error);
      notifyError("Something went wrong!")
    }
    setAccLoading(false);
  }, [reFetch, token]);

  useEffect(() => {
    const getData = async () => {
      setLoading(true);
      setData(null);
      try {
        const response = await axios.get(`${process.env.REACT_APP_BASE_API_URL}/customer/account-summary/get-data`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        formatData(response.data.data);
      } catch (error) {
        console.error(error);
      }
      setLoading(false);
    }
    getData();
  }, [formatData, reFetch, token])

  return (
    <>
      {loading && <Box mt={5}><Loading /></Box>}
      {data &&
        <Card sx={{ width: 650, mt: 5, borderRadius: "7px" }}>
          <TabContext value={tabValue} >
            <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
              <Tabs value={tabValue} onChange={handleTabChange} centered variant="fullWidth"
                TabIndicatorProps={{
                  style: {
                    backgroundColor: theme.mainColor
                  }
                }}
              >
                <Tab label={<Typography sx={{ fontSize: 17, fontWeight: "bold", color: theme.mainColor }}>Checking</Typography>} value="1" />
                <Tab label={<Typography sx={{ fontSize: 17, fontWeight: "bold", color: theme.mainColor }}>Savings</Typography>} value="2" />
              </Tabs>
            </Box>
            <TabPanel value="1">
              <Account data={data["checking"]} setData={setData} addAccount={addAccount} deleteAccount={deleteAccount} accLoading={accLoading} type={"Checking"} />
            </TabPanel>
            <TabPanel value="2">
              <Account data={data["savings"]} setData={setData} addAccount={addAccount} deleteAccount={deleteAccount} accLoading={accLoading} type={"Savings"} />
            </TabPanel>
          </TabContext>
        </Card>
      }
    </>
  );
}

export default AccountSummary;