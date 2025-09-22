import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../redux/store';
import { setUnreadCount } from '../redux/slices/notificationSlice';
import Sidebar from '../components/Sidebar';
import { motion, AnimatePresence } from 'framer-motion';
import { FaBell, FaExclamationCircle, FaCheckCircle } from 'react-icons/fa';
import Loading from '../components/Loading';

const Notifications: React.FC = () => {
  interface Notification {
    id: number;
    message: string;
    created_at: string;
    read: boolean;
  }

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const token = useSelector((state: RootState) => state.user.token);
  const dispatch = useDispatch();

  useEffect(() => {
    const fetchNotifications = async () => {
      setIsLoading(true);
      try {
        const response = await axios.get('http://localhost:8000/notifications', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setNotifications(response.data);
        const unread = response.data.filter((n: Notification) => !n.read).length;
        dispatch(setUnreadCount(unread));
      } catch (err) {
        setError('Failed to fetch notifications');
      } finally {
        setIsLoading(false);
      }
    };
    fetchNotifications();
  }, [token, dispatch]);

  const handleMarkRead = async (id: number) => {
    setIsLoading(true);
    try {
      await axios.post(
        `http://localhost:8000/notifications/${id}/read`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setNotifications(notifications.map((n) => (n.id === id ? { ...n, read: true } : n)));
      dispatch(setUnreadCount(notifications.filter((n) => !n.read).length - 1));
    } catch (err) {
      setError('Failed to mark notification as read');
    } finally {
      setIsLoading(false);
    }
  };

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
            <FaBell className="text-4xl text-indigo-600" />
            <h2 className="text-4xl font-bold text-gray-800">Notifications</h2>
          </motion.div>
          <motion.p
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-gray-600 mb-8 max-w-2xl"
          >
            Stay updated with the latest alerts about your tracked products. Mark notifications as read to keep your inbox organized.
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

          {notifications.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-center text-gray-500 bg-white p-8 rounded-xl shadow-lg"
            >
              <FaBell className="text-5xl text-gray-400 mx-auto mb-4" />
              <p className="text-lg">No notifications yet. We'll let you know when there's an update!</p>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="space-y-4"
            >
              <AnimatePresence>
                {notifications.map((notification) => (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    transition={{ duration: 0.3 }}
                    className={`p-4 rounded-xl shadow-md flex items-start space-x-4 ${
                      notification.read ? 'bg-gray-100' : 'bg-white'
                    }`}
                  >
                    <FaBell className={`text-2xl ${notification.read ? 'text-gray-400' : 'text-indigo-600'}`} />
                    <div className="flex-1">
                      <p className={`text-gray-800 ${notification.read ? 'text-gray-600' : 'font-medium'}`}>
                        {notification.message}
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        {new Date(notification.created_at).toLocaleString()}
                      </p>
                      {!notification.read && (
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleMarkRead(notification.id)}
                          className="mt-2 flex items-center text-indigo-600 hover:text-indigo-800 font-medium"
                        >
                          <FaCheckCircle className="mr-1" />
                          Mark as Read
                        </motion.button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </motion.div>
      </div>
    </>
  );
};

export default Notifications;