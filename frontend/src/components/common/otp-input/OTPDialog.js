import { useCallback, useState } from 'react';
import { Button, Dialog, DialogTitle, DialogContent } from '@mui/material';
import axios from "axios";
import useAuth from '../../../hooks/useAuth';
import OtpInput from 'react-otp-input';
import { notifySuccess, notifyError } from "../../../components/common/toast/ToastFunc";

const OTPDialog = (props) => {
  const { token } = useAuth();

  const { onVerified, showOTPDialog, setShowOTPDialog, otpSource } = props;
  const [otp, setOtp] = useState('');

  const verifyOTP = useCallback(async () => {
    try {
      const response = await axios.post(`${process.env.REACT_APP_BASE_API_URL}/auth/verify-otp`,
        {
          "user_id": "dbe01a0d28244883ad1e7927a25e34f1",
          "otp": otp,
          "otp_source": otpSource,
        },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      if (response.data.success) {
        notifySuccess(response.data.success)
        setShowOTPDialog(false);
        onVerified();
      }
    } catch (error) {
      console.error(error);
      notifyError(error.response.data.error)
    }
  }, [onVerified, otp, otpSource, setShowOTPDialog, token]);

  // useEffect(() => {
  //   console.log("Useeffect called");
  //   if (isInitialMount) {
  //     // setShowOTPDialog(false);
  //     generateOTP();
  //     isInitialMount.current = false;
  //   }
  // }, []);

  return (
    <Dialog open={showOTPDialog}>
      <DialogTitle>Enter OTP</DialogTitle>
      <DialogContent>
        <div style={{
          display: 'flex', // Display children in a row
          flexDirection: 'column', // Stack children vertically
          alignItems: 'center', // Align children in the center horizontally
          gap: '26px', // Gap between children, adjusted for dialog spacing
        }}>
          <OtpInput
            value={otp}
            onChange={setOtp}
            numInputs={6}
            renderInput={(props) => <input {...props} />}
            shouldAutoFocus
            inputStyle={{
              width: '1em', // Width of each input field
              height: '1.5em', // Height of the input field
              margin: '0 0.5em', // Margin between input fields
              fontSize: '2rem', // Font size of the input fields
              textAlign: 'center', // Center text inside inputs
              borderRadius: '8px', // Rounded corners for the input fields
              border: '1px solid #990000', // Border for the input fields
            }}
          />
          {/* <Button variant="contained" color="primary" onClick={() => setShowOTPDialog(false)}>
            Close
          </Button> */}
          <Button variant="contained" color="primary" onClick={() => verifyOTP()}>
            Verify OTP
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default OTPDialog;