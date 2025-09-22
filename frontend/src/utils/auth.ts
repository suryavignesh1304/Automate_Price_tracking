import axios from 'axios';

const API_URL = 'http://localhost:8000/auth';

export interface User {
  email: string;
}

export const login = async (email: string, password: string): Promise<string> => {
  try {
    const response = await axios.post(`${API_URL}/login`, { email, password });
    const { access_token } = response.data;
    localStorage.setItem('token', access_token);
    return access_token;
  } catch (error) {
    throw new Error('Login failed');
  }
};

export const logout = (): void => {
  localStorage.removeItem('token');
};

export const getCurrentUser = async (): Promise<User | null> => {
  const token = localStorage.getItem('token');
  if (!token) return null;
  try {
    const response = await axios.get(`${API_URL}/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching user:', error);
    localStorage.removeItem('token'); // Clear invalid token
    return null;
  }
};

export const getToken = (): string | null => {
  return localStorage.getItem('token');
};