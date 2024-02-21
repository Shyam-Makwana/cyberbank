import { useMemo } from "react";
import { MaterialReactTable, createMRTColumnHelper, useMaterialReactTable } from "material-react-table";
import { useTheme } from '@mui/material/styles';
import { Box, Button, Tooltip, IconButton } from "@mui/material";
import { Delete, Refresh, GroupAdd } from "@mui/icons-material";
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const columnHelper = createMRTColumnHelper();

const columns = [
    columnHelper.accessor("name", {
        header: "Name",
        size: 180,
    }),
    columnHelper.accessor("customer_id", {
        header: "Customer Id",
        size: 150,
    }),
    columnHelper.accessor("type", {
        header: "Type",
        size: 100,
    }),
    columnHelper.accessor("email", {
        header: "Email",
        size: 250,
    }),
];

const Table = (props) => {
    const { data, setData, loading, setReFetch } = props;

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
            row.original["name"],
            row.original["customer_id"],
            row.original["type"],
            row.original["email"],
        ]);

        const tableHeaders = ["No.", "Name", "Customer Id", "Type", "Email"];

        autoTable(doc, {
            head: [tableHeaders],
            body: tableData,
        });

        doc.save("account-access-list.pdf");
    };

    const deleteAccess = (id) => {
        const newList = data.filter((account) => account.id !== id);
        setData(newList);
    };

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
                <Tooltip title='Delete Record' placement="left">
                    <IconButton
                        color='error'
                        onClick={() => deleteAccess(row.original.id)}
                        sx={{ color: theme.mainColor }}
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
                    onClick={() =>
                        handleExportRows(table.getPrePaginationRowModel().rows)
                    }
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
            </Box>
        ),
        renderBottomToolbarCustomActions: ({ table }) => (
            <Button variant='outlined' startIcon={<GroupAdd />} disabled={loading} sx={{ ...buttonTheme }}>
                Grant Account Access
            </Button>
        ),
    });

    return <MaterialReactTable table={table} />;
};

export default Table;
