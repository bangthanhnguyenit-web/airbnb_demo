import axios, { type InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '../constants/apiConfig';
import { storage } from '../utils/storage';

export const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

axiosClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const cybersoftToken = storage.getCybersoftToken();
    const accessToken = storage.getAccessToken();

    if (cybersoftToken) {
      config.headers.set('tokenCybersoft', cybersoftToken);
    }
    if (accessToken) {
      config.headers.set('token', accessToken);
    }
    return config;
  },
  (error) => Promise.reject(error),
);
