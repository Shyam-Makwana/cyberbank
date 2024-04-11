import { useCallback, useState, useMemo } from 'react';
import { Button, Dialog, DialogTitle, DialogContent, DialogActions, Typography } from '@mui/material';
import { LoadingButton } from '@mui/lab';
import { useTheme } from '@mui/material/styles';
import { Send, Verified, Close } from '@mui/icons-material';
import axiosInstance from '../../../api/axios';
import OtpInput from 'react-otp-input';
import { notifySuccess, notifyError } from "../toast/ToastFunc";

const TransactionOTPDialog = (props) => {
  const { onVerified, showTransactionOTPDialog, setShowTransactionOTPDialog, otpSource } = props;
  const [otp, setOtp] = useState('');
  const [showWarning, setShowWarning] = useState(true);
  const [loading, setLoading] = useState(false);

  const theme = useTheme();

  const buttonTheme = useMemo(() => {
    return {
      color: 'white', backgroundColor: theme.mainColor, fontSize: 15, fontWeight: "bold", borderRadius: 2,
      '&:hover': {
        backgroundColor: '#b30000', color: 'white', fontSize: 15, fontWeight: "bold", borderRadius: 2
      },
    }
  }, [theme.mainColor]);

  const closeDialogBox = useCallback(() => {
    setShowTransactionOTPDialog(false);
    setOtp('');
  }, [setShowTransactionOTPDialog]);

  const generateOTP = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.post('/auth/generate-otp', {
        "otp_source": otpSource,
      });
      if (response.data.success) {
        setShowWarning(false);
        notifySuccess(response.data.success);
      }
    } catch (error) {
      console.error(error);
      notifyError(error.response.data.error);
    } finally {
      setLoading(false);
    }
  }, [otpSource]);

  const verifyOTP = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.post('/auth/verify-otp', {
        "otp": otp,
        "otp_source": otpSource,
      });
      if (response.data.success) {
        notifySuccess(response.data.success)
        setShowTransactionOTPDialog(false);
        onVerified();
      }
    } catch (error) {
      console.error(error);
      notifyError(error.response.data.error)
    } finally {
      setLoading(false);
    }
  }, [onVerified, otp, otpSource, setShowTransactionOTPDialog]);

  return (
    <Dialog open={showTransactionOTPDialog}>
      <DialogTitle sx={{ fontSize: 23, mb: 2 }}>OTP Verification</DialogTitle>
      <DialogContent>
        {showWarning ? (
          <Typography sx={{ fontSize: 20 }}>Please verify your details before proceeding.</Typography>
        ) : (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '26px',
          }}>
            <OtpInput
              value={otp}
              onChange={setOtp}
              numInputs={6}
              renderInput={(props) => <input {...props} />}
              shouldAutoFocus
              inputStyle={{
                width: '1em', height: '1.5em', margin: '0 0.5em', fontSize: '2rem',
                textAlign: 'center', borderRadius: '8px', border: '1px solid #990000'
              }}
            />
          </div>
        )}
      </DialogContent>
      <DialogActions>
        {showWarning ? (
          <>
            <Button onClick={() => closeDialogBox()} startIcon={<Close />} sx={{ mr: 1, color: theme.mainColor }}>Cancel</Button>
            <LoadingButton
              variant="contained"
              onClick={() => generateOTP()}
              loadingPosition="start"
              startIcon={<Send />}
              disabled={loading}
              loading={loading}
              sx={{ ...buttonTheme }}
            >
              {loading ? "Sending" : "Send OTP"}
            </LoadingButton>
          </>
        ) : (
          <>
            <Button onClick={() => closeDialogBox()} startIcon={<Close />} sx={{ mr: 1, color: theme.mainColor }}>Cancel</Button>
            <LoadingButton
              variant="contained"
              onClick={() => verifyOTP()}
              loadingPosition="start"
              startIcon={<Verified />}
              disabled={loading}
              loading={loading}
              sx={{ ...buttonTheme }}
            >
              {loading ? "Verifying" : "Verify OTP"}
            </LoadingButton>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default TransactionOTPDialog;