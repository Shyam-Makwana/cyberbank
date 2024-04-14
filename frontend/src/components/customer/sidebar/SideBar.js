import { useState, useCallback } from 'react';
import useAuth from '../../../hooks/useAuth';
import { Box, Stack, Typography, Divider, IconButton } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Menu as MenuClose, Home, AccountBalanceWallet, AccountCircle, Compress, CurrencyExchange, RequestQuote, MenuOpen, FactCheck } from '@mui/icons-material';
import { Sidebar, Menu, MenuItem } from 'react-pro-sidebar';
import AccountSummary from '../../../pages/customer/account-summary/AccountSummary';
import Profile from '../../../pages/customer/profile/Profile';
import DebitCredit from '../../../pages/customer/debit-credit/DebitCredit';
import FundTransfer from '../../../pages/customer/transfer-payment/TransferPayment';
import TransactionHistory from '../../../pages/customer/transaction-history/TransactionHistory';
import TransactionRequest from '../../../pages/customer/transaction-request/TransactionRequest';

const SideBar = () => {

    const { user } = useAuth();

    const [collapsed, setCollapsed] = useState(false);
    const [activeComponent, setActiveComponent] = useState('Account Summary');

    const menus = ['Account Summary', 'Profile', 'Debit/Credit', 'Transfer/Payment', 'Transaction History', 'Transaction Request'];
    const theme = useTheme();

    const renderActiveComponent = () => {
        switch (activeComponent) {
            case 'Account Summary':
                return <AccountSummary />;
            case 'Profile':
                return <Profile />;
            case 'Debit/Credit':
                return <DebitCredit />;
            case 'Transfer/Payment':
                return <FundTransfer />;
            case 'Transaction History':
                return <TransactionHistory />;
            case 'Transaction Request':
                return <TransactionRequest />;
            default:
                return <Typography variant="body1">Select a Menu</Typography>;
        }
    };

    const getMenuIcon = useCallback((menu) => {
        const getIcon = (menu) => {
            switch (menu) {
                case 'Account Summary':
                    return <AccountBalanceWallet />;
                case 'Profile':
                    return <AccountCircle />;
                case 'Debit/Credit':
                    return <Compress />;
                case 'Transfer/Payment':
                    return <CurrencyExchange />;
                case 'Transaction History':
                    return <RequestQuote />;
                case 'Transaction Request':
                    return <FactCheck />;
                default:
                    return <Home />;
            }
        };

        return (
            <IconButton sx={{ color: theme.mainColor }}>
                {getIcon(menu)}
            </IconButton>
        );
    }, [theme.mainColor]);


    return (
        <Box sx={{ display: "flex", height: 'calc(100vh - 65px)' }}>
            <Sidebar collapsed={collapsed} width="300px" sx={{ height: '100%', overflow: 'hidden' }}>
                <Stack
                    direction="row"
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: 1,
                    }}
                >
                    {!collapsed && <Stack direction="row" alignItems={"center"} justifyContent={"center"}>
                        <Typography variant="h6" noWrap sx={{ pt: 0.2, pl: 2, fontSize: 27 }}>
                            {user["first_name"]}
                        </Typography>
                    </Stack>}
                    {collapsed ?
                        <IconButton onClick={() => setCollapsed(!collapsed)}>
                            <MenuClose sx={{ color: "black", pl: 1.5, fontSize: 28 }} />
                        </IconButton> : <IconButton onClick={() => setCollapsed(!collapsed)}>
                            <MenuOpen sx={{ color: "black", fontSize: 28 }} />
                        </IconButton>
                    }
                </Stack>
                <Menu
                    menuItemStyles={{
                        button: {
                            // backgroundColor: 'red',
                            '&:hover': {
                                backgroundColor: 'lightgrey',
                            },
                        },
                    }}
                >
                    {menus.map((menu) => {
                        return (
                            <>
                                <div key={menu}>
                                    <Divider />
                                    <MenuItem
                                        key={menu}
                                        icon={getMenuIcon(menu)}
                                        onClick={() => setActiveComponent(menu)}
                                        rootStyles={{ fontSize: 19 }}
                                    >
                                        {menu}
                                    </MenuItem>
                                </div>
                            </>
                        )
                    })}
                    <Divider />
                </Menu>
            </Sidebar>
            <Box sx={{
                display: "flex",
                justifyContent: "center",
                alignItems: "flex-start",
                flexGrow: 1,
                // width:"85%",
                backgroundColor: "#EFEFEF",
                overflow: 'auto',
            }}>
                {renderActiveComponent()}
            </Box>
        </Box>
    );
}

export default SideBar;