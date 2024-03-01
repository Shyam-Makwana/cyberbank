import { createContext, useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
// import axios from 'axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState({ role: "", first_name: "" });
  const [token, setToken] = useState(null);
  const [isAppRendered, setIsAppRendered] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();

  const login = useCallback(async (token, role, first_name, expirationDate) => {
    // const response = await axios.get(
    //   `${process.env.REACT_APP_BASE_API_URL}/customer/user-info/get-data`, {
    //   headers: { Authorization: `Bearer ${token}` }
    // }
    // );
    // const responseData = response.data?.data;
    // const { role, first_name } = responseData;
    setToken(token);
    setUser({
      "role": role,
      "first_name": first_name
    })
    const tokenExpirationTime = expirationDate || new Date(new Date().getTime() + 1000 * 60 * 10);
    sessionStorage.setItem(
      'userData',
      JSON.stringify({
        user: {
          role,
          first_name
        },
        token,
        expiration: tokenExpirationTime.toISOString()
      })
    );
  }, []);

  const clearData = () => {
    setToken(null);
    setUser({});
    sessionStorage.removeItem('userData');
  };

  const logout = useCallback(() => {
    clearData();
    navigate("/");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const validateSessionData = async (sessionData) => {
    try {
      login(sessionData.token, sessionData.user?.role, sessionData.user?.first_name, new Date(sessionData.expiration));
      navigate(location.pathname);
      // const response = await axios.get(
      //   `${process.env.REACT_APP_BASE_API_URL}/customer/user-info/get-data`, {
      //   headers: { Authorization: `Bearer ${token}` }
      // }
      // );
      // const responseData = response.data?.data;
      // if (responseData.role === sessionData.user?.role && responseData.first_name === sessionData.user?.first_name) {
      //   login(sessionData.token, new Date(sessionData.expiration));
      //   navigate(location.pathname);
      // }
      // else {
      //   logout();
      // }
    } catch (error) {
      logout();
    }
    setIsAppRendered(true);
  };

  useEffect(() => {
    try {
      const sessionData = JSON.parse(sessionStorage.getItem('userData'));
      if (sessionData && sessionData.user && sessionData.token && new Date(sessionData.expiration) > new Date()) {
        validateSessionData(sessionData);
      }
      else {
        clearData();
        setIsAppRendered(true);
      }
    }
    catch (error) {
      logout();
      setIsAppRendered(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAppRendered }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;