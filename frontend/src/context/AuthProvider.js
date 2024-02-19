import { createContext, useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState({ role: "", name: "" });
  const [token, setToken] = useState(null);
  const [isAppRendered, setIsAppRendered] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();

  const login = useCallback((token, role, name, expirationDate) => {
    setToken(token);
    setUser({
      "role": role,
      "name": name
    })
    const tokenExpirationTime = expirationDate || new Date(new Date().getTime() + 1000 * 60 * 10);
    sessionStorage.setItem(
      'userData',
      JSON.stringify({
        user: {
          role,
          name
        },
        token,
        expiration: tokenExpirationTime.toISOString()
      })
    );
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser({});
    sessionStorage.removeItem('userData');
    navigate("/");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const url = location.pathname;
    console.log(url);
    const storedData = JSON.parse(sessionStorage.getItem('userData'));
    if (storedData && storedData.token && new Date(storedData.expiration) > new Date()) {
      login(storedData.token, storedData.user.role, storedData.user.name, new Date(storedData.expiration));
      navigate(location.pathname);
    }
    else {
      setToken(null);
      setUser({});
      sessionStorage.removeItem('userData');
    }
    setIsAppRendered(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAppRendered }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;