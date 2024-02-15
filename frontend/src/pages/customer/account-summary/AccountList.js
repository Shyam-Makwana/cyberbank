import React, { useState } from 'react'
import { Box, Card, Tab, Tabs } from '@mui/material';
import { TabContext, TabPanel } from '@mui/lab';
import Savings from './Savings';
import Current from './Current';

const AccountList = () => {
    const [value, setValue] = useState('1');

    const handleChange = (event, newValue) => {
        setValue(newValue);
    };

    return (
        <Card sx={{ minWidth: 500, width: "30%" }}>
            <TabContext value={value}>
                <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                    <Tabs value={value} onChange={handleChange} centered variant="fullWidth">
                        <Tab label="Savings" value="1" />
                        <Tab label="Current" value="2" />
                    </Tabs>
                </Box>
                <TabPanel value="1">
                    <Savings />
                </TabPanel>
                <TabPanel value="2">
                    <Current />
                </TabPanel>
            </TabContext>
        </Card>
    )
}

export default AccountList;