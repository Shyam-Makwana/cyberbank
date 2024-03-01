import { useMemo } from 'react';
import { Box, Button, Table, TableBody, TableCell, TableRow, Typography } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import { Numbers, Badge, AccountBalanceWallet, AttachMoney, VpnKey } from '@mui/icons-material';
import { AddCard, Delete } from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';

const Account = (props) => {

  const { data, addAccount, deleteAccount, accLoading, type } = props;
  const theme = useTheme();

  const buttonTheme = useMemo(() => {
    return {
      mt: 3, color: 'white', backgroundColor: theme.mainColor, fontSize: 15, fontWeight: "bold", borderRadius: 2,
      '&:hover': {
        backgroundColor: '#b30000', color: 'white', fontSize: 15, fontWeight: "bold", borderRadius: 2
      },
    }
  }, [theme.mainColor]);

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
                <TableCell>$ {data["account_balance"].toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell><AccountBalanceWallet /></TableCell>
                <TableCell>Account Type</TableCell>
                <TableCell>{data["account_type"]}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <Box sx={{ display: "flex", justifyContent: "center" }}>
            <LoadingButton
              onClick={() => deleteAccount(data["account_no"])}
              loading={accLoading}
              loadingPosition="start"
              startIcon={<Delete />}
              variant="contained"
              sx={{ ...buttonTheme }}
            >
              Delete
            </LoadingButton>
          </Box>
        </> :
        <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" minHeight="200px">
          <Typography sx={{ fontSize: 18 }}>
            There is no {type} account associated with this account.
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddCard />}
            onClick={() => addAccount(type)}
            sx={{ ...buttonTheme }}
          >
            Open {type} Account
          </Button>
        </Box>
      }
    </>
  );
}

export default Account;