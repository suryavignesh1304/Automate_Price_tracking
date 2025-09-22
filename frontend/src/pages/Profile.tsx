import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { RootState } from '../redux/store';
import Sidebar from '../components/Sidebar';
import { motion, AnimatePresence } from 'framer-motion';
import { FaUserCircle, FaExclamationCircle } from 'react-icons/fa';
import Loading from '../components/Loading';

const Profile: React.FC = () => {
  interface User {
    email: string;
    // Add other fields as per your user data structure
  }

  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const token = useSelector((state: RootState) => state.user.token);

  useEffect(() => {
    const fetchProfile = async () => {
      setIsLoading(true);
      try {
        const response = await axios.get('http://localhost:8000/auth/profile', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUser(response.data);
      } catch (err) {
        setError('Failed to fetch profile');
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, [token]);

  return (
    <>
      <AnimatePresence>{isLoading && <Loading />}</AnimatePresence>
      <div className="relative min-h-screen flex bg-gradient-to-br from-indigo-100 via-white to-purple-100">
        <Sidebar />
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="ml-64 p-8 w-full max-w-7xl mx-auto relative z-10"
        >
          {/* Background Animations */}
          <motion.div
            className="absolute inset-0 opacity-10"
            animate={{
              background: [
                'radial-gradient(circle, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 70%)',
                'radial-gradient(circle, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 70%)',
              ],
            }}
            transition={{ duration: 5, repeat: Infinity, repeatType: 'reverse' }}
          />

          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex items-center space-x-3 mb-6"
          >
            <FaUserCircle className="text-4xl text-indigo-600" />
            <h2 className="text-4xl font-bold text-gray-800">Your Profile</h2>
          </motion.div>
          <motion.p
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-gray-600 mb-8 max-w-2xl"
          >
            Manage your account details, update your password, or configure your preferences to enhance your price tracking experience.
          </motion.p>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-6 p-4 bg-red-100 text-red-700 rounded-lg flex items-center"
              >
                <FaExclamationCircle className="mr-2" />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {user ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 }}
              className="bg-white p-6 rounded-xl shadow-lg max-w-md"
            >
              <div className="flex items-center mb-4">
                <FaUserCircle className="text-3xl text-gray-400 mr-3" />
                <div>
                  <h3 className="text-xl font-semibold text-gray-800">Account Details</h3>
                  <p className="text-gray-600">Your personal information</p>
                </div>
              </div>
              <div className="border-t border-gray-200 pt-4">
                <p className="text-gray-700 mb-2">
                  <strong>Email:</strong> {user.email}
                </p>
                {/* Placeholder for password update or account deletion options */}
                <div className="mt-6 space-y-4">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="w-full bg-indigo-600 text-white p-3 rounded-lg hover:bg-indigo-700 transition font-medium shadow-md"
                    onClick={() => alert('Password update functionality coming soon!')}
                  >
                    Update Password
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="w-full bg-red-600 text-white p-3 rounded-lg hover:bg-red-700 transition font-medium shadow-md"
                    onClick={() => alert('Account deletion functionality coming soon!')}
                  >
                    Delete Account
                  </motion.button>
                </div>
              </div>
            </motion.div>
          ) : (
            !isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-center text-gray-500 bg-white p-8 rounded-xl shadow-lg"
              >
                <FaUserCircle className="text-5xl text-gray-400 mx-auto mb-4" />
                <p className="text-lg">Unable to load profile. Please try again.</p>
              </motion.div>
            )
          )}
        </motion.div>
      </div>
    </>
  );
};

export default Profile;