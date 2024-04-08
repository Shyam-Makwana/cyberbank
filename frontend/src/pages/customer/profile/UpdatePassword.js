import { useState, useCallback } from 'react';
import axiosInstance from '../../../api/axios';
import { Box, Button, Typography, Grid, FormControl, InputLabel, TextField, InputAdornment, IconButton } from '@mui/material';
import { Visibility, VisibilityOff, CheckCircle, Cancel, Save } from '@mui/icons-material';
import { LoadingButton } from '@mui/lab';
import { useTheme } from '@mui/material/styles';
import { styled } from '@mui/material/styles';
import { notifySuccess, notifyError } from "../../../components/common/toast/ToastFunc";

const CustomInput = styled(TextField)(({ theme }) => ({
  'label + &': {
    marginTop: theme.spacing(3),
  },
  '& .MuiInputBase-input': {
    height: "33px",
    borderRadius: 4,
    position: 'relative',
    backgroundColor: 'white',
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

const UpdatePassword = (props) => {

  const { buttonTheme } = props;

  const [userPassword, setUserPassword] = useState({ curr_password: '', new_password: '', confirm_new_password: '', show_curr_password: false, show_new_password: false, show_confirm_new_password: false });
  const [updPwdLoading, setUpdPwdLoading] = useState(false);

  const theme = useTheme();

  const handleMouseDownPassword = (event) => {
    event.preventDefault();
  };

  const checkPasswordCriteria = useCallback((password) => {
    const lengthCheck = password.length >= 12;
    const uppercaseCheck = /[A-Z]/.test(password);
    const lowercaseCheck = /[a-z]/.test(password);
    const numberCheck = /\d/.test(password);
    const symbolCheck = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    return lengthCheck && uppercaseCheck && lowercaseCheck && numberCheck && symbolCheck;
  }, []);

  const handleChangePassword = (event) => {
    const { name, value } = event.target;
    setUserPassword(prev => ({ ...prev, [name]: value }));
  };

  const handleClearPassword = () => {
    setUserPassword(prev => (
      Object.keys(prev).reduce((acc, key) => {
        acc[key] = typeof prev[key] === 'boolean' ? false : '';
        return acc;
      }, {})
    ));
  };

  const handleUpdatePassword = async () => {
    setUpdPwdLoading(true);
    try {
      const response = await axiosInstance.post('/customer/user-info/update-password', userPassword);
      console.log(response);
      if (response.data.message) {
        notifySuccess(response.data.message);
        handleClearPassword();
      }
      else {
        notifyError('Failed to update password');
      }
    } catch (error) {
      console.error('Error updating password', error);
      notifyError('Failed to update password');
    } finally {
      setUpdPwdLoading(false);
    }
  }

  return (
    <>
      <Typography align="center" sx={{ fontSize: "28px", mt: -2, mb: 2, color: theme.mainColor }}>Update Password</Typography>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={4}>
          <FormControl variant="standard" fullWidth sx={{ mb: 2 }}>
            <InputLabel shrink htmlFor="password-input" sx={{ fontWeight: "bold" }}>
              Current Password
            </InputLabel>
            <CustomInput
              id="curr_password-input"
              name="curr_password"
              value={userPassword['curr_password']}
              onChange={handleChangePassword}
              disabled={updPwdLoading}
              type={userPassword.confirm_curr_password ? 'text' : 'password'}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="toggle password visibility"
                      onClick={() => setUserPassword(prev => ({ ...prev, confirm_curr_password: !prev.confirm_curr_password }))}
                      onMouseDown={handleMouseDownPassword}
                    >
                      {userPassword.confirm_curr_password ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={4}>
          <FormControl variant="standard" fullWidth sx={{ mb: 2 }}>
            <InputLabel shrink htmlFor="password-input" sx={{ fontWeight: "bold" }}>
              New Password
            </InputLabel>
            <CustomInput
              id="new_password-input"
              name="new_password"
              value={userPassword['new_password']}
              onChange={handleChangePassword}
              disabled={updPwdLoading}
              type={userPassword.show_new_password ? 'text' : 'password'}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="toggle password visibility"
                      onClick={() => setUserPassword(prev => ({ ...prev, show_new_password: !prev.show_new_password }))}
                      onMouseDown={handleMouseDownPassword}
                    >
                      {userPassword.show_new_password ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </FormControl>
        </Grid>
        <Grid item xs={12} sm={4}>
          <FormControl variant="standard" fullWidth sx={{ mb: 2 }}>
            <InputLabel shrink htmlFor="password-input" sx={{ fontWeight: "bold" }}>
              Confirm New Password
            </InputLabel>
            <CustomInput
              id="confirm_new_password-input"
              name="confirm_new_password"
              value={userPassword['confirm_new_password']}
              onChange={handleChangePassword}
              disabled={updPwdLoading}
              type={userPassword.show_confirm_new_password ? 'text' : 'password'}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="toggle password visibility"
                      onClick={() => setUserPassword(prev => ({ ...prev, show_confirm_new_password: !prev.show_confirm_new_password }))}
                      onMouseDown={handleMouseDownPassword}
                    >
                      {userPassword.show_confirm_new_password ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </FormControl>
        </Grid>
        <Grid item xs={12}>
          {userPassword['new_password'] && (
            <Typography
              variant="body2"
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mt: -2,
                mb: 2,
                fontSize: "16px",
                color: checkPasswordCriteria(userPassword['new_password']) ? "green" : "red",
              }}
            >
              {checkPasswordCriteria(userPassword['new_password']) ?
                <CheckCircle sx={{ fontSize: 20, mr: 1, color: "green" }} /> :
                <Cancel sx={{ fontSize: 20, mr: 1, color: "red" }} />}
              At least 12 characters long, a combination of uppercase letters, lowercase letters, numbers, and symbols.
            </Typography>
          )}
        </Grid>
        <Box sx={{ display: "flex", justifyContent: "center", width: '100%' }}>
          <Button onClick={() => handleClearPassword()} startIcon={<Cancel />} disabled={updPwdLoading} sx={{ mr: 1, color: theme.mainColor }}>Cancel</Button>
          <LoadingButton
            onClick={handleUpdatePassword}
            loading={updPwdLoading}
            disabled={updPwdLoading}
            loadingPosition="start"
            startIcon={<Save />}
            variant="contained"
            sx={{ ...buttonTheme }}
          >
            Update
          </LoadingButton>
        </Box>
      </Grid>
    </>
  )
}

export default UpdatePassword