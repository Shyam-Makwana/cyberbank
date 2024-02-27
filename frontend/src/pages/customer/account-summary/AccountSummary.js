import { useEffect, useState, useCallback } from 'react';
import axios from "axios";
import { Box, Card, Tab, Tabs, Typography } from '@mui/material';
import { TabContext, TabPanel } from '@mui/lab';
import Savings from './Savings';
import Checking from './Checking';
import Loading from '../../../components/common/loading/Loading';
import { useTheme } from '@mui/material/styles';
import { notifySuccess, notifyError } from "../../../components/common/toast/ToastFunc";

const AccountSummary = () => {

  const [data, setData] = useState(null);
  const [tabValue, setTabValue] = useState('1');
  const [loading, setLoading] = useState(false);

  const theme = useTheme();

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const addAccount = useCallback(async () => {
    try {
      const response = await axios.get(`${process.env.REACT_APP_BASE_API_URL}/customer/account-summary/add-account`);
      setData(response.data.data);
      notifySuccess("Account added successfully!")
    } catch (error) {
      console.error(error);
      notifyError("Something went wrong!")
    }
  }, [setData]);

  useEffect(() => {
    const getData = async () => {
      setLoading(true);
      setData(null);
      try {
        const response = await axios.get(`${process.env.REACT_APP_BASE_API_URL}/customer/account-summary/get-data`);
        setData(response.data.data);
      } catch (error) {
        console.error(error);
      }
      setLoading(false);
    }
    getData();
  }, [])

  return (
    <>
      {loading && <Box mt={5}><Loading /></Box>}
      {data &&
        <Card sx={{ width: 600, mt: 5 }}>
          <TabContext value={tabValue}>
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
              <Checking data={data["checking"]} setData={setData} />
            </TabPanel>
            <TabPanel value="2">
              <Savings data={data["savings"]} setData={setData} addAccount={() => addAccount()} />
            </TabPanel>
          </TabContext>
        </Card>
      }
    </>
  );
}

export default AccountSummary;