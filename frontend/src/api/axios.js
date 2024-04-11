import axios from 'axios';

const axiosInstance = axios.create({
  baseURL: process.env.REACT_APP_BASE_API_URL,
});

axiosInstance.interceptors.request.use(
  (config) => {
    const sessionData = JSON.parse(sessionStorage.getItem('userData'));
    if (sessionData?.token) {
      config.headers['Authorization'] = `Bearer ${sessionData.token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  });

axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Handle errors
    console.log(error);
    if (error.response) {
      // Notify specific error message from server response
      throw new Error(error.response.data?.message);
    } else if (error.request) {
      // The request was made but no response was received
      throw new Error("Unable to complete the request. Please try again later.");
    } else {
      // Something happened in setting up the request that triggered an error
      throw new Error("An error occurred. Please try again.");
    }
  }
);

export default axiosInstance;
