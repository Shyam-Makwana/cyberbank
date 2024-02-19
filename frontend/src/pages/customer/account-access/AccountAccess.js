import { useState, useEffect } from "react";
import { Box } from "@mui/material";
import axios from "axios";
import Table from "./Table";

const DUMMY_DATA = [
	{
		id: 20,
		name: "Donald Trump",
		customer_id: "CB233483746",
		type: "Savings",
		email: "donald@usa.com",
	},
	{
		id: 35,
		name: "Joe Biden",
		customer_id: "CB287483754",
		type: "Current",
		email: "joe@usa.com",
	},
	{
		id: 37,
		name: "Dhairya Shah",
		customer_id: "CB297483787",
		type: "Savings",
		email: "shyam@usa.com",
	},
];

const AccountAccess = () => {
	const [data, setData] = useState([]);
	const [loading, setLoading] = useState(true);
	const [reFetch, setReFetch] = useState(false);

	useEffect(() => {
		const getData = async () => {
			setData([]);
			setLoading(true);
			try {
				await axios.get(
					`${process.env.REACT_APP_BASE_API_URL}/customer/account_access/get_data`
				);
				// setData(response.data.data);
				setData(DUMMY_DATA);
				setLoading(false);
			} catch (error) {
				console.error(error);
			}
			setLoading(false);
		};
		getData();
	}, [reFetch]);

	return (
		<Box mt={5}>
			<Table
				data={data}
				setData={setData}
				loading={loading}
				setReFetch={setReFetch}
			/>
		</Box>
	);
};

export default AccountAccess;
