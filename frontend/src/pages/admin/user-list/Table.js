import { useMemo } from "react";
import { MaterialReactTable, createMRTColumnHelper, useMaterialReactTable } from "material-react-table";
import { useTheme } from '@mui/material/styles';
import { Box, Button, Tooltip, Select, MenuItem, FormControl, InputLabel, IconButton } from '@mui/material';
import { Refresh, Delete } from "@mui/icons-material";
import dayjs from 'dayjs';
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const columnHelper = createMRTColumnHelper();

const columns = [
    columnHelper.accessor("id", {
        header: "User ID",
        size: 50,
    }),
    columnHelper.accessor("role", {
        header: "Role",
        size: 50,
    }),
    columnHelper.accessor("first_name", {
        header: "F Name",
        size: 30,
    }),
    columnHelper.accessor("last_name", {
        header: "L Name",
        size: 50,
    }),
    columnHelper.accessor("email_id", {
        header: "Email ID",
        size: 50,
    }),
    columnHelper.accessor("dob", {
        header: "DOB",
        size: 100,
    }),
    columnHelper.accessor("mobile_no", {
        header: "Mobile No",
        size: 50,
    }),
    columnHelper.accessor("address", {
        header: "Address",
        size: 50,
    }),
    columnHelper.accessor("city", {
        header: "City",
        size: 50,
    }),
    columnHelper.accessor("state", {
        header: "State",
        size: 50,
    }),
    columnHelper.accessor("zip_code", {
        header: "Zip Code",
        size: 50,
    }),
];

const Table = (props) => {
    const { data, loading, actionLoading, setReFetch, deleteUser, userType, setUserType } = props;

    const theme = useTheme();

    const buttonTheme = useMemo(() => {
        return {
            color: theme.mainColor, fontSize: 13, fontWeight: "bold", borderRadius: 2, borderColor: theme.mainColor, height: "45px",
            '&:hover': {
                backgroundColor: theme.mainColor, color: 'white', fontSize: 13, fontWeight: "bold", borderRadius: 2, borderColor: theme.mainColor
            },
        }
    }, [theme.mainColor]);

    const selectTheme = useMemo(() => ({
        '& .MuiInputLabel-root': {
            color: 'grey',
            '&.Mui-focused': {
                color: theme.mainColor,
            },
        },
        '& .MuiOutlinedInput-root': {
            width: '130px',
            height: '45px',
            '& fieldset': {
                borderColor: 'grey',
                borderRadius: '8px',
            },
            '&:hover fieldset': {
                borderColor: theme.mainColor,
            },
            '&.Mui-focused fieldset': {
                borderColor: theme.mainColor,
            },
        },
    }), [theme.mainColor]);

    const types = useMemo(() => {
        return ['All', 'Customer', 'Merchant', 'Employee', 'Manager'];
    }, []);

    const handleExportRows = (rows) => {
        const doc = new jsPDF();
        const tableData = rows.map((row, index) => [
            row.original["id"],
            row.original["role"],
            row.original["first_name"],
            row.original["last_name"],
            row.original["email_id"],
            dayjs(row.original["dob"]).format('MM/DD/YYYY'),
            row.original["mobile_no"],
            row.original["address"],
            row.original["city"],
            row.original["state"],
            row.original["zip_code"],
        ]);

        const tableHeaders = [
            "User ID", "Role", "First Name", "Last Name", "Email ID", "DOB", "Mobile No", "Address", "City", "State", "Zip Code",
        ];

        autoTable(doc, {
            head: [tableHeaders],
            body: tableData,
        });

        doc.save("users_list.pdf");
    };

    const table = useMaterialReactTable({
        columns,
        data,
        initialState: { columnVisibility: { address: false, city: false, state: false, zip_code: false } },
        state: { showLoadingOverlay: actionLoading, isLoading: loading },
        muiCircularProgressProps: {
            color: "primary",
            thickness: 5,
            size: 55,
        },
        muiSkeletonProps: {
            animation: "pulse",
            height: 28,
        },
        enableEditing: true,
        enableFullScreenToggle: false,
        enableRowSelection: true,
        paginationDisplayMode: "pages",
        muiPaginationProps: {
            rowsPerPageOptions: [5, 10, 15, 20, 30],
        },
        positionToolbarAlertBanner: "bottom",
        muiTableHeadCellProps: {
            sx: {
                fontSize: "18px",
            },
        },
        muiTableBodyCellProps: ({ row }) => ({
            sx: {
                fontSize: "15px",
                fontWeight: row.getIsSelected() ? "bold" : "normal",
            },
        }),

        renderRowActions: ({ row }) => (
            <Box sx={{ display: "flex", gap: "1rem" }}>
                <Tooltip title='Delete Record' placement="left">
                    <IconButton
                        color='error'
                        onClick={() => deleteUser(row.original.id)}
                        sx={{ color: theme.mainColor }}
                        disabled={actionLoading || row.id % 2 === 0}
                    >
                        <Delete />
                    </IconButton>
                </Tooltip>
            </Box>
        ),

        renderTopToolbarCustomActions: ({ table }) => (
            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: "15px",
                    padding: "5px",
                    flexWrap: "wrap",
                }}
            >
                <Tooltip arrow title='Refresh Data'>
                    <span>
                        <IconButton
                            disabled={loading || actionLoading}
                            onClick={() => setReFetch((prev) => !prev)}
                            sx={{ color: theme.mainColor }}
                        >
                            <Refresh />
                        </IconButton>
                    </span>
                </Tooltip>
                <FormControl sx={{ ...selectTheme }}>
                    <InputLabel>User Type</InputLabel>
                    <Select
                        label="User Type"
                        name="userType"
                        value={userType}
                        onChange={(event) => setUserType(event.target.value)}
                        disabled={loading || actionLoading}
                    >
                        {types.map((type, index) => (
                            <MenuItem key={index} value={type}>{type}</MenuItem>
                        ))}
                    </Select>
                </FormControl>
                <Button
                    disabled={
                        table.getPrePaginationRowModel().rows.length === 0 || loading || actionLoading
                    }
                    onClick={() => handleExportRows(table.getPrePaginationRowModel().rows)}
                    startIcon={<FileDownloadIcon />}
                    variant='outlined'
                    sx={{ ...buttonTheme }}
                >
                    Export All
                </Button>
                <Button
                    disabled={
                        (!table.getIsSomeRowsSelected() && !table.getIsAllRowsSelected()) || loading || actionLoading
                    }
                    onClick={() => handleExportRows(table.getSelectedRowModel().rows)}
                    startIcon={<FileDownloadIcon />}
                    variant='outlined'
                    sx={{ ...buttonTheme }}
                >
                    Export Sel
                </Button>
            </Box >
        ),
    });

    return <MaterialReactTable table={table} />;
};

export default Table;
