import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaEdit, FaTrash, FaExternalLinkAlt,FaExclamationCircle, FaTimes } from 'react-icons/fa';

interface ProductCardProps {
  product: {
    id: number;
    product_name: string;
    product_url: string;
    current_price: number | null;
    desired_price: number;
  };
  onEdit: (id: number, updatedProduct: { desired_price: number }) => void;
  onDelete: (id: number) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onEdit, onDelete }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newDesiredPrice, setNewDesiredPrice] = useState(product.desired_price.toString());
  const [error, setError] = useState('');

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseFloat(newDesiredPrice);
    if (isNaN(price) || price <= 0) {
      setError('Please enter a valid price');
      return;
    }
    onEdit(product.id, { desired_price: price });
    setIsModalOpen(false);
    setError('');
    setNewDesiredPrice(price.toString());
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="bg-white p-6 rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800 truncate">{product.product_name}</h3>
          <FaExternalLinkAlt className="text-gray-400 hover:text-indigo-600 cursor-pointer" />
        </div>
        <div className="space-y-2">
          <p className="text-gray-600">
            <span className="font-medium">Current Price:</span>{' '}
            {product.current_price ? `₹${product.current_price.toFixed(2)}` : 'Fetching...'}
          </p>
          <p className="text-gray-600">
            <span className="font-medium">Desired Price:</span> ₹{product.desired_price.toFixed(2)}
          </p>
          <a
            href={product.product_url}
            className="text-indigo-600 hover:underline font-medium flex items-center"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FaExternalLinkAlt className="mr-1" />
            View Product
          </a>
        </div>
        <div className="mt-4 flex space-x-3">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsModalOpen(true)}
            className="flex-1 bg-yellow-500 text-white px-4 py-2 rounded-lg hover:bg-yellow-600 transition shadow-md flex items-center justify-center"
          >
            <FaEdit className="mr-2" />
            Edit
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => onDelete(product.id)}
            className="flex-1 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition shadow-md flex items-center justify-center"
          >
            <FaTrash className="mr-2" />
            Delete
          </motion.button>
        </div>
      </motion.div>

      {/* Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="bg-white p-6 rounded-xl shadow-2xl w-full max-w-md"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold text-gray-800">Edit Desired Price</h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <FaTimes />
                </button>
              </div>
              {error && (
                <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg flex items-center">
                  <FaExclamationCircle className="mr-2" />
                  {error}
                </div>
              )}
              <form onSubmit={handleEditSubmit}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    New Desired Price
                  </label>
                  <input
                    type="number"
                    value={newDesiredPrice}
                    onChange={(e) => setNewDesiredPrice(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                    placeholder="Enter new desired price"
                    required
                  />
                </div>
                <div className="flex space-x-3">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    type="submit"
                    className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition shadow-md"
                  >
                    Save
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 bg-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-400 transition shadow-md"
                  >
                    Cancel
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ProductCard;