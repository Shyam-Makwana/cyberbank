import { useMemo } from "react";
import { MaterialReactTable, createMRTColumnHelper, useMaterialReactTable } from "material-react-table";
import { useTheme } from '@mui/material/styles';
import { Box, Button, Tooltip, IconButton } from "@mui/material";
import { Refresh } from "@mui/icons-material";
// import dayjs from 'dayjs';
import FileDownloadIcon from "@mui/icons-material/FileDownload";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const columnHelper = createMRTColumnHelper();

const columns = [
    columnHelper.accessor("id", {
        header: "User ID",
        size: 100,
    }),
    columnHelper.accessor("first_name", {
        header: "First Name",
        size: 50,
    }),
    columnHelper.accessor("last_name", {
        header: "Last Name",
        size: 50,
    }),
    columnHelper.accessor("email_id", {
        header: "Email ID",
        size: 100,
    }),
    // columnHelper.accessor("dob", {
    //     header: "DOB",
    //     size: 100,
    // }),
    columnHelper.accessor("mobile_no", {
        header: "Mobile No",
        size: 100,
    }),
    columnHelper.accessor("address", {
        header: "Address",
        size: 100,
    }),
    columnHelper.accessor("city", {
        header: "City",
        size: 100,
    }),
    columnHelper.accessor("state", {
        header: "State",
        size: 100,
    }),
    columnHelper.accessor("zip_code", {
        header: "Zip Code",
        size: 100,
    }),
];

const Table = (props) => {
    const { data, loading, setReFetch } = props;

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
        // Map over the rows to create data in the format needed for autoTable
        const tableData = rows.map((row, index) => [
            row.original["id"],
            row.original["first_name"],
            row.original["last_name"],
            row.original["email_id"],
            // Uncomment if you decide to include the date of birth (DOB) field later
            // dayjs(row.original["dob"]).format('DD/MM/YYYY'), // Assuming you want to format the DOB
            row.original["mobile_no"],
            row.original["address"],
            row.original["city"],
            row.original["state"],
            row.original["zip_code"],
        ]);

        // Define the headers for the PDF table based on the columns array
        const tableHeaders = [
            "User ID",
            "First Name",
            "Last Name",
            "Email ID",
            // "DOB", // Uncomment if DOB field is included
            "Mobile No",
            "Address",
            "City",
            "State",
            "Zip Code",
        ];

        // Use autoTable to add the table to the document
        autoTable(doc, {
            head: [tableHeaders],
            body: tableData,
        });

        // Save the PDF document
        doc.save("users_list.pdf");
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
