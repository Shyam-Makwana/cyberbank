import { useEffect, useState, useMemo, useCallback } from 'react';
import axiosInstance from '../../../api/axios';
import dayjs from 'dayjs';
import { Box, Card, Typography, InputBase, Button, Grid, FormControl, InputLabel, Autocomplete, TextField } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import { styled } from '@mui/material/styles';
import { useTheme } from '@mui/material/styles';
import { Save, Edit, Close, CheckCircle, Cancel, Delete } from '@mui/icons-material';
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
    '&.Mui-disabled': {
      color: 'black',
      fontWeight: 'bold',
      backgroundColor: '#f2f2f2'
    },
  },
}));

const Profile = (props) => {

  const { externalUser } = props;

  const [originalData, setOriginalData] = useState(null);
  const [editData, setEditData] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [crudLoading, setCrudLoading] = useState(false);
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

  const handleEdit = () => {
    setEditData(prev => ({ ...prev, password: '' }))
    setEditMode(true);
  };

  const handleCancel = () => {
    setEditMode(false);
    setEditData(originalData); // Reset changes
  };

  const handleSave = async () => {
    setCrudLoading(true);
    try {
      // Simulate API call
      const response = await axiosInstance.post('/customer/user-info/update-profile', editData);
      if (response.data.message) {
        notifySuccess('Profile updated successfully!');
        setEditMode(false);
        setReFetch(!reFetch);
      }
      else {
        notifyError('Failed to update profile');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      notifyError('Failed to update profile');
    } finally {
      setCrudLoading(false);
    }
  };

  const handleDelete = async () => {
    setCrudLoading(true);
    try {
      // Simulate API call
      // const response = await axiosInstance.post('/customer/user-info/update-profile', editData);
      const response = await new Promise(resolve => setTimeout(resolve, 3000));
      if (response.data.message) {
        notifySuccess('Request in process');
      }
      else {
        notifyError('Failed to delete account');
      }
    } catch (error) {
      console.error('Error deleting account:', error);
      notifyError('Failed to delete account');
    } finally {
      setCrudLoading(false);
    }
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
        const response = await axiosInstance.get('/customer/user-info/get-data');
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
                <Button onClick={handleCancel} startIcon={<Close />} sx={{ mr: 1, color: theme.mainColor }}>Cancel</Button>
                <LoadingButton
                  onClick={handleSave}
                  loading={crudLoading}
                  disabled={crudLoading}
                  loadingPosition="start"
                  startIcon={<Save />}
                  variant="contained"
                  sx={{ ...buttonTheme }}
                >
                  Save
                </LoadingButton>
              </>
            ) : (
              <>
                <Button variant="contained" onClick={() => handleEdit()} startIcon={<Edit />} disabled={crudLoading} sx={{ ...buttonTheme }}>Edit Profile</Button>
                {!externalUser &&
                  <LoadingButton
                    onClick={() => handleDelete()}
                    loading={crudLoading}
                    disabled={crudLoading}
                    loadingPosition="start"
                    startIcon={<Delete />}
                    variant="contained"
                    sx={{ ...buttonTheme, ml: 2 }}
                  >
                    Delete Account
                  </LoadingButton>
                }
              </>
            )}
          </Box>
        </Card>
      }
    </>
  );
};

export default Profile;