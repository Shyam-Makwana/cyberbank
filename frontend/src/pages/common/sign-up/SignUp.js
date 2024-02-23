import { useState, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Box, Stack, Typography, TextField, Grid, Select, MenuItem, FormControl, InputLabel, Checkbox, Link, IconButton, InputAdornment, ListItemText, Autocomplete } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import ReCAPTCHA from 'react-google-recaptcha';
import { Visibility, VisibilityOff, Send, CheckCircle, Cancel } from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';
import { notifySuccess, notifyError } from '../../../components/common/toast/ToastFunc';
import usStatesList from '../../../assests/data/usStatesList';

const SignUp = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const captchaRef = useRef(null);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    mobileNo: '',
    dob: '',
    address: '',
    city: '',
    state: '',
    zipcode: '',
    idType: '',
    idNumber: '',
    accountTypes: [],
    password: '',
    confirmPassword: '',
    showPassword: false,
    showConfirmPassword: false,
  });
  const [errorMessage, setErrorMessage] = useState('');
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
    '&:hover': {
      backgroundColor: '#b30000',
      color: 'white',
      fontSize: 18,
      fontWeight: 'bold',
      borderRadius: 2,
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
    setErrorMessage('');
    const captchaToken = captchaRef.current.getValue();
    captchaRef.current.reset();

    try {
      console.log(formData);
      const response = await axios.post(`${process.env.REACT_APP_BASE_API_URL}/auth/signup`, {
        formData,
        captchaToken,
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
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        mt: "140px",
      }}
    >
      <Box
        component="form"
        noValidate
        autoComplete="off"
        onSubmit={handleSubmit}
        sx={{
          width: '100%',
          maxWidth: 700,
          p: 2,
          boxShadow: 10,
          borderRadius: 2,
          textAlign: 'center',
        }}
      >
        <Typography variant="h4" component="h1" color={theme.mainColor} pb={2}>
          Sign Up
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              fullWidth
              required
              label="First Name"
              variant="outlined"
              name="firstName"
              value={formData.firstName}
              onChange={handleInputChange}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              fullWidth
              required
              label="Last Name"
              variant="outlined"
              name="lastName"
              value={formData.lastName}
              onChange={handleInputChange}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              required
              label="Email ID"
              variant="outlined"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              fullWidth
              required
              label="Mobile No"
              variant="outlined"
              name="mobileNo"
              value={formData.mobileNo}
              onChange={handleInputChange}
            />
          </Grid>
          <Grid item xs={6} md={3}>
            <TextField
              fullWidth
              required
              label="DOB"
              type="date"
              format="MM/dd/yyyy"
              InputLabelProps={{
                shrink: true,
              }}
              name="dob"
              value={formData.dob}
              onChange={handleInputChange}
            />
          </Grid>
          <Grid item xs={12} md={5}>
            <TextField
              fullWidth
              required
              label="Address"
              variant="outlined"
              name="address"
              value={formData.address}
              onChange={handleInputChange}
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              required
              label="City"
              variant="outlined"
              name="city"
              value={formData.city}
              onChange={handleInputChange}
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
                  required
                  label="State"
                  variant="outlined"
                  name="state"
                />
              )}
              value={usStatesList.find(state => state.name === formData.state) || null}
              onChange={(event, newValue) => {
                setFormData({ ...formData, state: newValue ? newValue.name : '' });
              }}
              ListboxProps={{ style: { maxHeight: '200px', overflow: 'auto' } }}
            />
          </Grid>

          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              required
              label="Zipcode"
              variant="outlined"
              name="zipcode"
              value={formData.zipcode}
              onChange={handleInputChange}
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <FormControl fullWidth>
              <InputLabel>ID Type</InputLabel>
              <Select
                label="ID Type"
                name="idType"
                value={formData.idType}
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
              required
              label="ID Number"
              variant="outlined"
              name="idNumber"
              value={formData.idNumber}
              onChange={handleInputChange}
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <FormControl fullWidth>
              <InputLabel>Type of Account</InputLabel>
              <Select
                multiple
                required
                label="Type of Account"
                value={formData.accountTypes}
                renderValue={(selected) => selected.join(', ')}
                onChange={(event) => setFormData({ ...formData, accountTypes: event.target.value })}
              >
                {['Checking', 'Savings'].map((type) => (
                  <MenuItem key={type} value={type}>
                    <Checkbox checked={formData.accountTypes.indexOf(type) > -1} />
                    <ListItemText primary={type} />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              required
              type={formData.showPassword ? 'text' : 'password'}
              label="Create Password"
              variant="outlined"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="toggle password visibility"
                      onClick={() => setFormData(prev => ({ ...prev, showPassword: !prev.showPassword }))}
                      onMouseDown={handleMouseDownPassword}
                    >
                      {formData.showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              required
              type={formData.showConfirmPassword ? 'text' : 'password'}
              label="Re-enter Password"
              variant="outlined"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="toggle confirm password visibility"
                      onClick={() => setFormData(prev => ({ ...prev, showConfirmPassword: !prev.showConfirmPassword }))}
                      onMouseDown={handleMouseDownPassword}
                    >
                      {formData.showConfirmPassword ? <VisibilityOff /> : <Visibility />}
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
          <Grid item xs={12} display="flex" justifyContent="center">
            <ReCAPTCHA
              sitekey={process.env.REACT_APP_SITE_KEY}
              ref={captchaRef}
            />
          </Grid>
          <Grid item xs={12} >
            {errorMessage && (
              <Typography color="red" variant="h6" mb={1}>
                {errorMessage}
              </Typography>
            )}
            <LoadingButton
              type="submit"
              loading={loading}
              loadingPosition="start"
              startIcon={<Send />}
              variant="contained"
              sx={buttonTheme}
            >
              Sign Up
            </LoadingButton>
          </Grid>
          <Grid item xs={12} sm={6} sx={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center' }}>
            <Link href="#" sx={{ textDecoration: 'none', color: theme.mainColor }}>
              <Typography variant="h6">
                Forgot password?
              </Typography>
            </Link>
          </Grid>
          <Grid item xs={12} sm={6} sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
            <Stack
              direction="row"
              spacing={1}
            >
              <Typography variant="h6">
                Already a customer?
              </Typography>
              <Link href="/login" sx={{ textDecoration: 'none', color: theme.mainColor }}>
                <Typography variant="h6">
                  Login
                </Typography>
              </Link>
            </Stack>
          </Grid>

        </Grid>
      </Box>
    </Box>
  );
};

export default SignUp;