import './index.css';
import { Route, Routes } from 'react-router-dom';
import useAuth from './hooks/useAuth';
import CustomerSidebar from './components/customer/sidebar/SideBar';
import MerchantSidebar from './components/customer/sidebar/SideBar';
import Navbar from './components/common/navbar/Navbar';
import Home from './pages/common/home/Home';
import About from './pages/common/about/About';
import Contact from './pages/common/contact/Contact';
import SignUp from './pages/common/sign-up/SignUp';
import Login from './pages/common/login/Login';
import NotFound from './components/common/not-found/NotFound';
import Toast from "./components/common/toast/Toast";

const App = () => {

  const { token, user, isAppRendered } = useAuth();

  const renderSidebar = () => {
    switch (user["role"]) {
      case '1055':
        return <CustomerSidebar />;
      case '1545':
        return <MerchantSidebar />;
      default:
        return <CustomerSidebar />;
    }
  };

  return (
    <>
      <Toast />
      <Navbar />
      <Routes>
        {isAppRendered &&
          (!!token ? (
            <>
              <Route exact path="/" element={<Login />} />
              <Route exact path="/home" element={<Home />} />
              <Route exact path="/contact" element={<Contact />} />
              <Route exact path="/about" element={<About />} />
              <Route exact path="/banking" element={renderSidebar()} />
              <Route path="*" element={<NotFound />} />
            </>
          ) : (
            <>
              <Route exact path="/" element={<Home />} />
              <Route exact path="/home" element={<Home />} />
              <Route exact path="/contact" element={<Contact />} />
              <Route exact path="/about" element={<About />} />
              <Route exact path="/sign-up" element={<SignUp />} />
              <Route exact path="/login" element={<Login />} />
              <Route path="*" element={<NotFound />} />
            </>
          ))
        }
      </Routes>
    </>
  );
}

export default App;