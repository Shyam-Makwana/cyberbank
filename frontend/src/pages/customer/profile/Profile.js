import { useEffect, useState, useMemo, useCallback } from 'react';
import useAuth from '../../../hooks/useAuth';
import axios from "axios";
import dayjs from 'dayjs';
import { Box, Card, Typography, InputBase, Button, Grid, FormControl, InputLabel, Autocomplete, TextField } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import { styled } from '@mui/material/styles';
import { useTheme } from '@mui/material/styles';
import { Save, Edit, Close, CheckCircle, Cancel } from '@mui/icons-material';
import Loading from '../../../components/common/loading/Loading';
import { notifySuccess, notifyError } from "../../../components/common/toast/ToastFunc";
import usStatesList from '../../../assests/data/usStatesList';

const BootstrapInput = styled(InputBase)(({ theme }) => ({
  'label + &': {
    marginTop: theme.spacing(3),
  },
  '& .MuiInputBase-input': {
    height: "33px",
    borderRadius: 4,
    position: 'relative',
    backgroundColor: 'white',
    border: '1px solid grey',
    fontSize: 16,
    width: '100%',
    padding: '10px 12px',
    // '&:focus': {
    //   boxShadow: `#990000 0 0 0 0.1rem`,
    //   borderColor: "#990000",
    // },
    // Adjusting for disabled fields to make text darker for readability
    '&.Mui-disabled': {
      color: 'black', // Make disabled text more readable
      fontWeight: 'bold',
      backgroundColor: '#f2f2f2' // Slightly darker background for disabled fields
    },
  },
}));

const Profile = () => {

  const { token } = useAuth();

  const [originalData, setOriginalData] = useState(null);
  const [editData, setEditData] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [reFetch, setReFetch] = useState(false);

  const theme = useTheme();

  const buttonTheme = useMemo(() => {
    return {
      color: 'white', backgroundColor: theme.mainColor, fontSize: 15, fontWeight: "bold", borderRadius: 2,
      '&:hover': {
        backgroundColor: '#b30000', color: 'white', fontSize: 15, fontWeight: "bold", borderRadius: 2
      },
    }
  }, [theme.mainColor]);

  const handleEditClick = () => {
    setEditData(prev => ({ ...prev, password: '' }))
    setEditMode(true);
  };

  const handleCancelClick = () => {
    setEditMode(false);
    setEditData(originalData); // Reset changes
  };

  const handleSaveClick = async () => {
    setEditLoading(true);
    try {
      // Simulate API call
      const response = await axios.post(`${process.env.REACT_APP_BASE_API_URL}/customer/user-info/update-profile`, editData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data.message) {
        notifySuccess('Profile updated successfully!'); // Uncomment if you have toast notifications setup
        setEditMode(false);
        setReFetch(!reFetch);
      }
      else {
        notifyError('Failed to update profile.'); // Uncomment if you have toast notifications setup
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      // notifyError('Failed to update profile.'); // Uncomment if you have toast notifications setup
    }
    setEditLoading(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setEditData((prevData) => ({ ...prevData, [name]: value }));
  };

  useEffect(() => {
    const getData = async () => {
      setLoading(true);
      setOriginalData(null);
      setEditData(null);
      try {
        const response = await axios.get(`${process.env.REACT_APP_BASE_API_URL}/customer/user-info/get-data`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = {
          ...response.data.data,
          dob: dayjs(response.data.data["dob"]).format('MM/DD/YYYY'),
          password: '******'
        }
        setOriginalData(data);
        setEditData(data);
      } catch (error) {
        console.error(error);
      }
      setLoading(false);
    }
    getData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reFetch]);

  const checkPasswordCriteria = useCallback((password) => {
    const lengthCheck = password.length >= 12;
    const uppercaseCheck = /[A-Z]/.test(password);
    const lowercaseCheck = /[a-z]/.test(password);
    const numberCheck = /\d/.test(password);
    const symbolCheck = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    return lengthCheck && uppercaseCheck && lowercaseCheck && numberCheck && symbolCheck;
  }, []);

  const renderTextField = (label, name, disabled) => (
    <FormControl variant="standard" fullWidth sx={{ mb: 0 }}>
      <InputLabel shrink htmlFor={`${name}-input`} sx={{ fontWeight: "bold" }}>
        {label}
      </InputLabel>
      <BootstrapInput
        id={`${name}-input`}
        name={name}
        value={editData[name]}
        onChange={(e) => setEditData((prevData) => ({ ...prevData, [name]: e.target.value }))}
        disabled={disabled}
      />
    </FormControl>
  );

  return (
    <>
      {loading && <Box mt={5}><Loading /></Box>}
      {editData &&
        <Card sx={{ p: 3, mt: 5, borderRadius: "7px", maxWidth: 800, display: "flex", flexDirection: "column", justifyItems: "center", alignItems: "center" }}>
          <Typography align="center" sx={{ fontSize: "28px", mb: 3, color: theme.mainColor }}>{editMode ? 'Edit Profile Information' : 'Profile Information'}</Typography>
          <Grid container spacing={2}>
            {/* User ID, Email, Role */}
            <Grid item xs={12} sm={4}>{renderTextField('User ID', 'user_id', true)}</Grid>
            <Grid item xs={12} sm={4}>{renderTextField('Email', 'email_id', true)}</Grid>
            <Grid item xs={12} sm={4}>{renderTextField('Role', 'role', true)}</Grid>

            {/* First Name, Last Name, Mobile */}
            <Grid item xs={12} sm={4}>{renderTextField('First Name', 'first_name', !editMode)}</Grid>
            <Grid item xs={12} sm={4}>{renderTextField('Last Name', 'last_name', !editMode)}</Grid>
            <Grid item xs={12} sm={4}>{renderTextField('Mobile No', 'mobile_no', !editMode)}</Grid>

            {/* DOB, Address, City */}
            <Grid item xs={12} sm={4}>{renderTextField('DOB', 'dob', true)}</Grid>
            <Grid item xs={12} sm={4}>{renderTextField('Address', 'address', !editMode)}</Grid>
            <Grid item xs={12} sm={4}>{renderTextField('City', 'city', !editMode)}</Grid>

            {/* State, Zip Code, Password */}
            <Grid item xs={12} sm={4}>
              {editMode ? (
                <Autocomplete
                  options={usStatesList}
                  getOptionLabel={(option) => option.name}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="State"
                      variant="outlined"
                      name="state"
                    />
                  )}
                  value={usStatesList.find(state => state.name === editData.state) || null}
                  onChange={(event, newValue) => {
                    setEditData((prevData) => ({ ...prevData, state: newValue ? newValue.name : '' }));
                  }}
                  ListboxProps={{ style: { maxHeight: '200px', overflow: 'auto', borderRadius: '8px' } }}
                  sx={{ width: '100%', mt: 3 }}
                />
              ) : (
                renderTextField('State', 'state', true)
              )}
            </Grid>
            <Grid item xs={12} sm={4}>{renderTextField('Zip Code', 'zip_code', !editMode)}</Grid>
            <Grid item xs={12} sm={4}>
              <FormControl variant="standard" fullWidth sx={{ mb: 2 }}>
                <InputLabel shrink htmlFor="password-input" sx={{ fontWeight: "bold" }}>
                  Password
                </InputLabel>
                <BootstrapInput
                  id="password-input"
                  name="password"
                  value={editData["password"]}
                  onChange={(e) => handleChange(e)}
                  disabled={!editMode}
                  type={editMode ? 'text' : 'password'}
                />
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              {editMode && editData.password && (
                <Typography
                  variant="body2"
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mb: 1,
                    fontSize: "16px",
                    color: checkPasswordCriteria(editData.password) ? "green" : "red",
                  }}
                >
                  {checkPasswordCriteria(editData.password) ?
                    <CheckCircle sx={{ fontSize: 20, mr: 1, color: "green" }} /> :
                    <Cancel sx={{ fontSize: 20, mr: 1, color: "red" }} />}
                  At least 12 characters long, a combination of uppercase letters, lowercase letters, numbers, and symbols.
                </Typography>
              )}
            </Grid>
          </Grid>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
            {editMode ? (
              <>
                <Button onClick={handleCancelClick} startIcon={<Close />} sx={{ mr: 1, color: theme.mainColor }}>Cancel</Button>
                <LoadingButton
                  onClick={handleSaveClick}
                  loading={editLoading}
                  disabled={editLoading}
                  loadingPosition="start"
                  startIcon={<Save />}
                  variant="contained"
                  sx={{ ...buttonTheme }}
                >
                  Save
                </LoadingButton>
              </>
            ) : (
              <Button variant="contained" onClick={handleEditClick} startIcon={<Edit />} sx={{ ...buttonTheme }}>Edit Profile</Button>
            )}
          </Box>
        </Card>
      }
    </>
  );
};

export default Profile;