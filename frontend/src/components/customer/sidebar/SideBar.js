import React, { useState } from 'react';
import { styled, useTheme } from '@mui/material/styles';
import { Box, Stack, Drawer, CssBaseline, AppBar, Toolbar, List, Typography, Divider, IconButton, ListItem, ListItemButton, ListItemIcon, ListItemText } from '@mui/material';
import { Close, Menu, Home, AccountBalanceWallet, AccountCircle, Compress, CurrencyExchange, RequestQuote, FormatListNumbered, Logout } from '@mui/icons-material';
import AccountSummary from '../../../pages/customer/account-summary/AccountSummary';
import Profile from '../../../pages/customer/profile/Profile';
import DebitCredit from '../../../pages/customer/debit-credit/DebitCredit';
import FundTransfer from '../../../pages/customer/fund-transfer/FundTransfer';
import TransactionHistory from '../../../pages/customer/transaction-history/TransactionHistory';
import AccountAccess from '../../../pages/customer/account-access/AccountAccess';

const drawerWidth = 270;

const Main = styled('main', { shouldForwardProp: (prop) => prop !== 'open' })(
    ({ theme, open }) => ({
        flexGrow: 1,
        padding: theme.spacing(3),
        transition: theme.transitions.create('margin', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.leavingScreen,
        }),
        marginLeft: `-${drawerWidth}px`,
        ...(open && {
            transition: theme.transitions.create('margin', {
                easing: theme.transitions.easing.easeOut,
                duration: theme.transitions.duration.enteringScreen,
            }),
            marginLeft: 0,
        }),
    }),
);

const SideBar = (props) => {
    const { setIsLoggedIn } = props;
    const theme = useTheme();
    const [open, setOpen] = useState(true);
    const [activeComponent, setActiveComponent] = useState('Account Summary');

    const menus = ['Account Summary', 'Profile', 'Debit Credit', 'Fund Transfer', 'Transaction History', 'Account Access'];

    const handleDrawerOpen = () => {
        setOpen(true);
    };

    const handleDrawerClose = () => {
        setOpen(false);
    };

    const renderActiveComponent = () => {
        switch (activeComponent) {
            case 'Account Summary':
                return <AccountSummary />;
            case 'Profile':
                return <Profile />;
            case 'Debit Credit':
                return <DebitCredit />;
            case 'Fund Transfer':
                return <FundTransfer />;
            case 'Transaction History':
                return <TransactionHistory />;
            case 'Account Access':
                return <AccountAccess />;
            default:
                return <Typography variant="body1">Select a menu item</Typography>;
        }
    };
    const listIcons = (menu) => {
        switch (menu) {
            case 'Account Summary':
                return <AccountBalanceWallet />;
            case 'Profile':
                return <AccountCircle />;
            case 'Debit Credit':
                return <Compress />;
            case 'Fund Transfer':
                return <CurrencyExchange />;
            case 'Transaction History':
                return <RequestQuote />;
            case 'Account Access':
                return <FormatListNumbered />;
            default:
                return <Home />;
        }
    };

    return (
        <Box sx={{ display: 'flex' }}>
            <CssBaseline />
            <AppBar position="fixed" open={open} sx={{ color: "black", backgroundColor: "white" }}>
                <Toolbar>
                    <IconButton
                        color="inherit"
                        aria-label="open drawer"
                        onClick={handleDrawerOpen}
                        edge="start"
                        sx={{ mr: 2, color: "black", ...(open && { display: 'none' }) }}
                    >
                        <Menu sx={{ fontSize: 28 }} />
                    </IconButton>
                    <Typography variant="h6" noWrap component="div" sx={{ fontSize: 25 }}>
                        CyberBank
                    </Typography>
                </Toolbar>
            </AppBar>
            <Drawer
                sx={{
                    width: drawerWidth,
                    flexShrink: 0,
                    '& .MuiDrawer-paper': {
                        width: drawerWidth,
                        boxSizing: 'border-box',
                    },
                }}
                variant="persistent"
                anchor="left"
                open={open}
            >
                <Stack
                    direction="row"
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: 1,
                        ...theme.mixins.toolbar,
                    }}
                >
                    <Stack direction="row" alignItems={"center"} justifyContent={"center"}>
                        <Typography variant="h6" noWrap sx={{ pt: 0.2, pl: 1, fontSize: 25 }}>
                            Shyam
                        </Typography>
                    </Stack>
                    <IconButton onClick={handleDrawerClose}>
                        <Close sx={{ color: "black" }} />
                    </IconButton>
                </Stack>
                <Divider />
                <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <List>
                        {menus.map((menu) => (
                            <ListItem key={menu} disablePadding>
                                <ListItemButton onClick={() => setActiveComponent(menu)}>
                                    <ListItemIcon>
                                        <IconButton
                                            sx={{ color: "black", ml: -0.5 }}
                                        >
                                            {listIcons(menu)}
                                        </IconButton>
                                    </ListItemIcon>
                                    <ListItemText primary={menu} sx={{ ml: -1.5 }} />
                                </ListItemButton>
                            </ListItem>
                        ))}
                    </List>
                    <Box sx={{ flexGrow: 1 }}></Box>
                    <List>
                        <ListItem disablePadding>
                            <ListItemButton onClick={() => setIsLoggedIn(false)}>
                                <ListItemIcon>
                                    <Logout sx={{ color: "black" }} />
                                </ListItemIcon>
                                <ListItemText primary="Logout" sx={{ ml: -2 }} />
                            </ListItemButton>
                        </ListItem>
                    </List>
                </Box>
            </Drawer>
            <Main open={open}>
                <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", p: 3, m: -3, pt: "100px", minHeight: "100vh", backgroundColor: "#EFEFEF" }}>
                    {renderActiveComponent()}
                </Box>
            </Main>
        </Box>
    );
}

export default SideBar;