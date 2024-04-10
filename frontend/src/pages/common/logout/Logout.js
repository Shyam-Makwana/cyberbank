import { useEffect } from "react";
import useAuth from "../../../hooks/useAuth";

const Logout = () => {
  const { logout } = useAuth();

  useEffect(() => {
    console.log("Logout");
    logout();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};

export default Logout;