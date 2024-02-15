import React from 'react';
import { Table, TableBody, TableCell, TableRow, Typography } from '@mui/material';
import { Numbers, Badge, AccountBalanceWallet, AttachMoney, VpnKey } from '@mui/icons-material';

const Savings = ({ accountHolder = "Shyam Makwana", accountNumber = "123456789", routingNumber = "987654321", amount = "10000000", accountType = "Savingss" }) => {
    return (
        <>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                Account Details
            </Typography>
            <Table size="small">
                <TableBody>
                    <TableRow>
                        <TableCell><Badge /></TableCell>
                        <TableCell>Holder Name</TableCell>
                        <TableCell>{accountHolder}</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell><VpnKey /></TableCell>
                        <TableCell>Account Number</TableCell>
                        <TableCell>{accountNumber}</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell><Numbers /></TableCell>
                        <TableCell>Routing Number</TableCell>
                        <TableCell>{routingNumber}</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell><AttachMoney /></TableCell>
                        <TableCell>Amount</TableCell>
                        <TableCell>${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</TableCell>
                    </TableRow>
                    <TableRow>
                        <TableCell><AccountBalanceWallet /></TableCell>
                        <TableCell>Account Type</TableCell>
                        <TableCell>{accountType}</TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        </>
    );
}

export default Savings;