import React, { useState } from 'react';
import { Box, Button, Card, CardContent, IconButton, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { Delete, GroupAdd } from '@mui/icons-material';

const AccountAccessList = () => {
    const [accessList, setAccessList] = useState([
        // Example data - replace or dynamically fetch as needed
        { number: 1, type: "Savings", name: "Alice Johnson", customerId: "AJ2023", mailId: "alice@example.com" },
        { number: 2, type: "Current", name: "Bob Smith", customerId: "BS2023", mailId: "bob@example.com" },
        { number: 3, type: "Savings", name: "Charlie Davis", customerId: "CD2023", mailId: "charlie@example.com" },
        // Add more entries as needed
    ]);

    const handleDelete = (customerId) => {
        const newList = accessList.filter(account => account.customerId !== customerId);
        setAccessList(newList);
    };

    return (
        <Card sx={{ mt: 4, minWidth: 700, mx: "auto" }}>
            <CardContent>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                    Account Access List
                </Typography>
                <Box sx={{ overflowX: 'auto' }}>
                    {accessList.length > 0 ? (
                        <Table size="small" stickyHeader aria-label="sticky table">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Number</TableCell>
                                    <TableCell>Type</TableCell>
                                    <TableCell>Name</TableCell>
                                    <TableCell>Customer ID</TableCell>
                                    <TableCell>Mail ID</TableCell>
                                    <TableCell align="right">Action</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {accessList.map((account) => (
                                    <TableRow key={account.customerId}>
                                        <TableCell>{account.number}</TableCell>
                                        <TableCell>{account.type}</TableCell>
                                        <TableCell>{account.name}</TableCell>
                                        <TableCell>{account.customerId}</TableCell>
                                        <TableCell>{account.mailId}</TableCell>
                                        <TableCell align="right">
                                            <IconButton onClick={() => handleDelete(account.customerId)}>
                                                <Delete />
                                            </IconButton>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <Typography variant="body1" sx={{ my: 2 }}>
                            No individuals currently have access to make transactions on your behalf.
                        </Typography>
                    )}
                </Box>
                <Box display="flex" justifyContent="flex-end" mt={2}>
                    <Button variant="contained" startIcon={<GroupAdd />}>Grant Account Access</Button>
                </Box>
            </CardContent>
        </Card>
    );
}

export default AccountAccessList;