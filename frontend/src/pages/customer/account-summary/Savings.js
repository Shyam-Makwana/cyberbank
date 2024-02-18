import { Box, Button, Table, TableBody, TableCell, TableRow, Typography } from '@mui/material';
import { Numbers, Badge, AccountBalanceWallet, AttachMoney, VpnKey } from '@mui/icons-material';
import { AddCard } from '@mui/icons-material';

const Savings = (props) => {

    const { data, setData } = props;

    const addSavingsAccount = () => {
        setData(prev => ({
            ...prev,
            "savings": {
                "account_holder": "Shyam Makwana",
                "account_no": 2707199924,
                "routing_no": 87293733,
                "account_type": "Savings",
                "account_balance": 4330
            }
        }))
    }

    return (
        <>
            {Object.keys(data).length !== 0 ?
                <>
                    <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                        Account Details
                    </Typography>
                    <Table size="medium">
                        <TableBody sx={{
                            '& .MuiTableCell-root': {
                                fontSize: 17,
                            },
                        }}>
                            <TableRow>
                                <TableCell><Badge /></TableCell>
                                <TableCell>Holder Name</TableCell>
                                <TableCell>{data["account_holder"]}</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell><VpnKey /></TableCell>
                                <TableCell>Account Number</TableCell>
                                <TableCell>{data["account_no"]}</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell><Numbers /></TableCell>
                                <TableCell>Routing Number</TableCell>
                                <TableCell>{data["routing_no"]}</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell><AttachMoney /></TableCell>
                                <TableCell>Amount</TableCell>
                                <TableCell>${data["account_balance"].toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell><AccountBalanceWallet /></TableCell>
                                <TableCell>Account Type</TableCell>
                                <TableCell>{data["account_type"]}</TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </> :
                <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" minHeight="200px">
                    <Typography variant="body1" sx={{ mb: 2 }}>
                        There is no Savings account associated with this account.
                    </Typography>
                    <Button variant="contained" startIcon={<AddCard />} onClick={() => addSavingsAccount()}>Open Savings Account</Button>
                </Box>
            }
        </>
    );
}

export default Savings;