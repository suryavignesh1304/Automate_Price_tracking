import React from 'react';
import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../redux/store';
import { clearUser } from '../redux/slices/userSlice';
import { motion } from 'framer-motion';
import { FaHome, FaBox, FaUser, FaBell, FaSignOutAlt } from 'react-icons/fa';

const Sidebar: React.FC = () => {
  const notifications = useSelector((state: RootState) => state.notifications.unreadCount);
  const dispatch = useDispatch();

  const handleLogout = () => {
    dispatch(clearUser());
    window.location.href = '/login';
  };

  const navItems = [
    { to: '/', label: 'Home', icon: <FaHome className="mr-3" /> },
    { to: '/products', label: 'Products', icon: <FaBox className="mr-3" /> },
    { to: '/profile', label: 'Profile', icon: <FaUser className="mr-3" /> },
    { to: '/notifications', label: 'Notifications', icon: <FaBell className="mr-3" />, hasBadge: true },
  ];

  return (
    <motion.div
      initial={{ x: -300 }}
      animate={{ x: 0 }}
      transition={{ duration: 0.5 }}
      className="w-64 h-screen bg-gradient-to-b from-indigo-600 to-purple-600 text-white fixed shadow-lg"
    >
      <div className="p-6">
        <motion.h2
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-2xl font-bold flex items-center"
        >
          <FaBox className="mr-2" />
          Price Tracker
        </motion.h2>
      </div>
      <nav className="mt-4">
        {navItems.map((item, index) => (
          <motion.div
            key={item.to}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + index * 0.1 }}
            className="relative"
          >
            <Link
              to={item.to}
              className="flex items-center py-3 px-6 text-white hover:bg-indigo-700 transition-colors duration-200"
            >
              {item.icon}
              <span>{item.label}</span>
              {item.hasBadge && notifications > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  className="absolute right-4 bg-red-500 text-white text-xs rounded-full px-2 py-1"
                >
                  {notifications}
                </motion.span>
              )}
            </Link>
          </motion.div>
        ))}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.7 }}
        >
          <button
            onClick={handleLogout}
            className="flex items-center w-full py-3 px-6 text-white hover:bg-indigo-700 transition-colors duration-200"
          >
            <FaSignOutAlt className="mr-3" />
            <span>Logout</span>
          </button>
        </motion.div>
      </nav>
    </motion.div>
  );
};

export default Sidebar;