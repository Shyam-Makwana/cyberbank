import { useCallback, useMemo } from "react";
import { MaterialReactTable, createMRTColumnHelper, useMaterialReactTable } from "material-react-table";
import { useTheme } from '@mui/material/styles';
import { Box, Button, Tooltip, IconButton } from "@mui/material";
import { Refresh } from "@mui/icons-material";
import dayjs from 'dayjs';
import axios from 'axios';
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { notifyError, notifySuccess } from "../../../components/common/toast/ToastFunc";

const columnHelper = createMRTColumnHelper();

const columns = [
    columnHelper.accessor("id", {
        header: "Transaction ID",
        size: 250,
    }),
    columnHelper.accessor("from_acc", {
        header: "From Acc",
        size: 250,
    }),
    columnHelper.accessor("to_acc", {
        header: "To Acc",
        size: 250,
    }),
    columnHelper.accessor("status", {
        header: "Status",
        size: 50,
    }),
    columnHelper.accessor("amount", {
        header: "Amount",
        size: 50,
    }),
    columnHelper.accessor("created_at", {
        header: "Time",
        size: 100,
    }),
    columnHelper.accessor("type", {
        header: "Type",
        size: 100,
    }),
];

const Table = (props) => {
    const { data, setData, loading, setLoading, setReFetch } = props;

    const theme = useTheme();

    const buttonTheme = useMemo(() => {
        return {
            color: theme.mainColor, fontSize: 13, fontWeight: "bold", borderRadius: 2, borderColor: theme.mainColor,
            '&:hover': {
                backgroundColor: theme.mainColor, color: 'white', fontSize: 13, fontWeight: "bold", borderRadius: 2, borderColor: theme.mainColor
            },
        }
    }, [theme.mainColor]);

    const handleExportRows = (rows) => {
        const doc = new jsPDF();
        const tableData = rows.map((row, index) => [
            index + 1,
            row.original["id"],
            row.original["status"],
            row.original["from_acc"],
            row.original["to_acc"],
            row.original["amount"],
            dayjs(row.original["created_at"]).format('DD/MM/YYYY HH:mm:ss'), // Format date
            row.original["type"],
        ]);

        const tableHeaders = ["No.", "Transaction ID", "Status", "From Account", "To Account", "Amount", "Date & Time", "Type"];

        autoTable(doc, {
            head: [tableHeaders],
            body: tableData,
        });

        doc.save("transaction_history_list.pdf");
    };

    const approveTransaction = useCallback(async (transaction_id) => {
        setData([]);
        setLoading(true);
        try {
            const response = await axios.post(
                `${process.env.REACT_APP_BASE_API_URL}/transaction/approve-transaction`, { transaction_id }
            );
            setData(response.data);
            notifySuccess("Transaction Approved successfully!");
            setReFetch(prev => !prev);
        } catch (error) {
            console.error(error);
            notifyError("Something went wrong!");
        }
        setLoading(false);
    }, [setData, setLoading, setReFetch]);

    const rejectTransaction = useCallback(async (transaction_id) => {
        setData([]);
        setLoading(true);
        try {
            const response = await axios.post(
                `${process.env.REACT_APP_BASE_API_URL}/transaction/reject-transaction`, { transaction_id }
            );
            setData(response.data);
            notifySuccess("Transaction Rejected successfully!");
            setReFetch(prev => !prev);
        } catch (error) {
            console.error(error);
            notifyError("Something went wrong!");
        }
        setLoading(false);
    }, [setData, setLoading, setReFetch]);

    const table = useMaterialReactTable({
        columns,
        data,
        state: { isSaving: loading },
        muiCircularProgressProps: {
            color: "primary",
            thickness: 5,
            size: 55,
        },
        muiSkeletonProps: {
            animation: "pulse",
            height: 28,
        },
        enableFullScreenToggle: false,
        enableRowSelection: true,
        paginationDisplayMode: "pages",
        enableEditing: true,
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
        renderRowActions: ({ row, table }) => (
            <Box sx={{ display: "flex", gap: "1rem" }}>
                <Tooltip title='Approve Transaction' placement="left">
                    <Button onClick={() => approveTransaction(row.original.id)} sx={{ color: theme.mainColor }}>Accept</Button>
                </Tooltip>
                <Tooltip title='Reject Transaction' placement="top">
                    <Button onClick={() => rejectTransaction(row.original.id)} sx={{ color: theme.mainColor }}>Reject</Button>
                </Tooltip>
            </Box>
        ),

        renderTopToolbarCustomActions: ({ table }) => (
            <Box
                sx={{
                    display: "flex",
                    gap: "5px",
                    padding: "5px",
                    flexWrap: "wrap",
                }}
            >
                <Tooltip arrow title='Refresh Data'>
                    <span>
                        <IconButton
                            disabled={loading}
                            onClick={() => setReFetch((prev) => !prev)}
                            sx={{ color: theme.mainColor }}
                        >
                            <Refresh />
                        </IconButton>
                    </span>
                </Tooltip>
                <Button
                    disabled={
                        table.getPrePaginationRowModel().rows.length === 0 || loading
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
                        (!table.getIsSomeRowsSelected() && !table.getIsAllRowsSelected()) ||
                        loading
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
