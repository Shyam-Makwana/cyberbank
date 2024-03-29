import axios from 'axios';

const axiosInstance = axios.create({
  baseURL: process.env.REACT_APP_BASE_API_URL,
});

axiosInstance.interceptors.request.use((config) => {
  const sessionData = JSON.parse(sessionStorage.getItem('userData'));
  if (sessionData?.token) {
    config.headers['Authorization'] = `Bearer ${sessionData.token}`;
  }
  return config;
}, (error) => {
  console.log(error);
  return Promise.reject(error);
});

export default axiosInstance;
