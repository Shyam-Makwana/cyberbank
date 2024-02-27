import { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Box, Typography, TextField, Grid, Select, MenuItem, FormControl, InputLabel, Checkbox, IconButton, InputAdornment, ListItemText, Autocomplete } from '@mui/material';
import dayjs from 'dayjs';
import { DemoContainer } from '@mui/x-date-pickers/internals/demo';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LoadingButton } from '@mui/lab';
// import ReCAPTCHA from 'react-google-recaptcha';
import { Visibility, VisibilityOff, Send, CheckCircle, Cancel } from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';
import { notifySuccess, notifyError } from '../../../components/common/toast/ToastFunc';
import usStatesList from '../../../assests/data/usStatesList';
import SignUpImage from "../../../assests/images/signup.png";

const SignUp = () => {

  const theme = useTheme();
  const navigate = useNavigate();
  // const captchaRef = useRef(null);

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email_id: '',
    mobile_no: '',
    dob: dayjs(),
    address: '',
    city: '',
    state: '',
    zip_code: '',
    id_type: '',
    id_number: '',
    account_types: [],
    role: '',
    password: '',
    confirm_password: '',
    show_password: false,
    show_confirm_password: false,
  });
  // const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleMouseDownPassword = (event) => {
    event.preventDefault();
  };

  const buttonTheme = useMemo(() => ({
    mt: 1,
    color: 'white',
    backgroundColor: theme.mainColor,
    fontSize: 18,
    fontWeight: 'bold',
    borderRadius: 2,
    height: "45px",
    '&:hover': {
      backgroundColor: '#b30000',
      color: 'white',
      fontSize: 18,
      fontWeight: 'bold',
      borderRadius: 2,
    },
  }), [theme.mainColor]);

  const textFieldTheme = useMemo(() => ({
    '& label.Mui-focused': {
      color: theme.mainColor,
    },
    '& .MuiOutlinedInput-root': {
      '& fieldset': {
        borderColor: 'grey',
        borderRadius: '7px',
      },
      '&:hover fieldset': {
        borderColor: theme.mainColor,
      },
      '&.Mui-focused fieldset': {
        border: '1px solid #990000',
      },
    },
  }), [theme.mainColor]);

  const selectTheme = useMemo(() => ({
    '& .MuiInputLabel-root': {
      color: 'grey',
      '&.Mui-focused': {
        color: theme.mainColor,
      },
    },
    '& .MuiOutlinedInput-root': {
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

  const checkPasswordCriteria = useCallback((password) => {
    const lengthCheck = password.length >= 12;
    const uppercaseCheck = /[A-Z]/.test(password);
    const lowercaseCheck = /[a-z]/.test(password);
    const numberCheck = /\d/.test(password);
    const symbolCheck = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    return lengthCheck && uppercaseCheck && lowercaseCheck && numberCheck && symbolCheck;
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    // setErrorMessage('');
    // const captchaToken = captchaRef.current.getValue();
    // captchaRef.current.reset();
    setFormData(prev => ({ ...prev, dob: dayjs(prev["dob"]).format('MM/DD/YYYY') }))

    try {
      const response = await axios.post(`${process.env.REACT_APP_BASE_API_URL}/auth/signup`, {
        ...formData,
        dob: dayjs(formData["dob"]).format('MM/DD/YYYY')
        // captchaToken,
      });

      if (response.data.success) {
        notifySuccess('Signup Successful!');
        navigate('/login');
      } else {
        // setErrorMessage('Signup failed');
        notifyError('Signup failed');
      }
    } catch (error) {
      console.error(error);
      // setErrorMessage('Signup failed');
      notifyError('Signup failed');
    }
    setLoading(false);
  };

  return (
    <Grid container spacing={2} sx={{ alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 65px)' }}>
      <Grid item xs={12} md={4} lg={4}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            width: "100%",
            height: "100%",
            mt: "65px",
            m: 2
          }}>
          <Typography sx={{ fontSize: "30px", color: theme.mainColor, fontWeight: "500" }}>
            Create Bank Account from anywhere
          </Typography>
          <Box
            component="img"
            sx={{
              height: 350,
              width: 470,
              mt: 3
            }}
            alt="Registration Image"
            src={SignUpImage}
          />
        </Box>
      </Grid>

      <Grid item xs={12} md={8} lg={8}
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Box
          component="form"
          noValidate
          autoComplete="off"
          sx={{
            maxWidth: 785,
            p: 2,
          }}
        >
          <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', mb: 3 }}>
            <Typography variant="h5" sx={{ color: theme.mainColor }}>
              Get started absolutely free.
            </Typography>
          </Grid>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                fullWidth
                label="First Name"
                variant="outlined"
                name="first_name"
                value={formData.first_name}
                onChange={handleInputChange}
                sx={{ ...textFieldTheme }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                fullWidth
                label="Last Name"
                variant="outlined"
                name="last_name"
                value={formData.last_name}
                onChange={handleInputChange}
                sx={{ ...textFieldTheme }}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Email ID"
                variant="outlined"
                name="email_id"
                value={formData.email_id}
                onChange={handleInputChange}
                sx={{ ...textFieldTheme }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                fullWidth
                label="Mobile No"
                variant="outlined"
                name="mobile_no"
                value={formData.mobile_no}
                onChange={handleInputChange}
                sx={{ ...textFieldTheme }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={4} sx={{ mt: -1 }}>
              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DemoContainer components={['DatePicker']}>
                  <DatePicker
                    label="Date of Birth"
                    onChange={(newDate) => setFormData(prev => ({ ...prev, dob: newDate }))}
                  />
                </DemoContainer>
              </LocalizationProvider>
            </Grid>
            <Grid item xs={12} sm={6} md={4}>
              <TextField
                fullWidth
                label="Address"
                variant="outlined"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                sx={{ ...textFieldTheme }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="City"
                variant="outlined"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
                sx={{ ...textFieldTheme }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <Autocomplete
                fullWidth
                options={usStatesList}
                getOptionLabel={(option) => option.name}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="State"
                    variant="outlined"
                    name="state"
                    sx={{
                      ...textFieldTheme
                    }}
                  />
                )}
                value={usStatesList.find(state => state.name === formData.state) || null}
                onChange={(event, newValue) => {
                  setFormData({ ...formData, state: newValue ? newValue.name : '' });
                }}
                ListboxProps={{ style: { maxHeight: '200px', overflow: 'auto', borderRadius: '8px' } }}
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Zip Code"
                variant="outlined"
                name="zip_code"
                value={formData.zip_code}
                onChange={handleInputChange}
                sx={{ ...textFieldTheme }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth sx={{ ...selectTheme }}>
                <InputLabel>ID Type</InputLabel>
                <Select
                  label="ID Type"
                  name="id_type"
                  value={formData.id_type}
                  onChange={handleInputChange}
                >
                  <MenuItem value="Passport">Passport</MenuItem>
                  <MenuItem value="License">License</MenuItem>
                  <MenuItem value="SSN">SSN</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="ID Number"
                variant="outlined"
                name="id_number"
                value={formData.id_number}
                onChange={handleInputChange}
                sx={{ ...textFieldTheme }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth sx={{ ...selectTheme }}>
                <InputLabel>Type of Account</InputLabel>
                <Select
                  multiple
                  required
                  label="Type of Account"
                  value={formData.account_types}
                  renderValue={(selected) => selected.join(', ')}
                  onChange={(event) => setFormData({ ...formData, account_types: event.target.value })}
                >
                  {['Checking', 'Savings'].map((type) => (
                    <MenuItem key={type} value={type}>
                      <Checkbox checked={formData.account_types.indexOf(type) > -1} />
                      <ListItemText primary={type} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth sx={{ ...selectTheme }}>
                <InputLabel>Role</InputLabel>
                <Select
                  label="Role"
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                >
                  <MenuItem value="Customer">Customer</MenuItem>
                  <MenuItem value="Merchant">Merchant</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                type={formData.show_password ? 'text' : 'password'}
                label="Create Password"
                variant="outlined"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                sx={{ ...textFieldTheme }}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="toggle password visibility"
                        onClick={() => setFormData(prev => ({ ...prev, show_password: !prev.show_password }))}
                        onMouseDown={handleMouseDownPassword}
                      >
                        {formData.show_password ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                type={formData.show_confirm_password ? 'text' : 'password'}
                label="Re-enter Password"
                variant="outlined"
                name="confirm_password"
                value={formData.confirm_password}
                onChange={handleInputChange}
                sx={{ ...textFieldTheme }}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="toggle confirm password visibility"
                        onClick={() => setFormData(prev => ({ ...prev, show_confirm_password: !prev.show_confirm_password }))}
                        onMouseDown={handleMouseDownPassword}
                      >
                        {formData.show_confirm_password ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12}>
              {formData.password && (
                <Typography
                  variant="body2"
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mb: 1,
                    fontSize: "16px",
                    color: checkPasswordCriteria(formData.password) ? "green" : "red",
                  }}
                >
                  {checkPasswordCriteria(formData.password) ?
                    <CheckCircle sx={{ fontSize: 20, mr: 1, color: "green" }} /> :
                    <Cancel sx={{ fontSize: 20, mr: 1, color: "red" }} />}
                  At least 12 characters long, a combination of uppercase letters, lowercase letters, numbers, and symbols.
                </Typography>
              )}
            </Grid>
            {/* <Grid item xs={12} display="flex" justifyContent="center">
              <ReCAPTCHA
                sitekey={process.env.REACT_APP_SITE_KEY}
                ref={captchaRef}
              />
            </Grid> */}
            <Grid item xs={12}>
              <LoadingButton
                onClick={handleSubmit}
                loading={loading}
                loadingPosition="start"
                startIcon={<Send />}
                variant="contained"
                sx={{ ...buttonTheme, mt: -1.5 }}
                fullWidth
              >
                Sign Up
              </LoadingButton>
            </Grid>
            <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
              <Link to="/login" style={{ textDecoration: 'none', color: theme.mainColor }}>
                <Typography sx={{ fontSize: "18px", fontWeight: "500" }}>
                  Already a customer? Login
                </Typography>
              </Link>
            </Grid>
          </Grid>
        </Box>
      </Grid>
    </Grid>
  );
};

export default SignUp;
