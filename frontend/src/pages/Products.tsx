import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { RootState } from '../redux/store';
import Sidebar from '../components/Sidebar';
import ProductCard from '../components/ProductCard';
import { motion, AnimatePresence } from 'framer-motion';
import { FaExclamationCircle, FaShoppingBag } from 'react-icons/fa';
import Loading from '../components/Loading';

const Products: React.FC = () => {
  interface Product {
    id: number;
    product_name: string;
    product_url: string;
    current_price: number | null;
    desired_price: number;
  }

  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const token = useSelector((state: RootState) => state.user.token);

  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true);
      try {
        const response = await axios.get('http://localhost:8000/products', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setProducts(response.data);
      } catch (err) {
        setError('Failed to fetch products');
      } finally {
        setIsLoading(false);
      }
    };
    fetchProducts();
  }, [token]);

  const handleDelete = async (id: number) => {
    setIsLoading(true);
    try {
      await axios.delete(`http://localhost:8000/products/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProducts(products.filter((p) => p.id !== id));
    } catch (err) {
      setError('Failed to delete product');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = async (id: number, updatedProduct: Partial<Product>) => {
    setIsLoading(true);
    try {
      const response = await axios.put(`http://localhost:8000/products/${id}`, updatedProduct, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProducts(products.map((p) => (p.id === id ? response.data : p)));
    } catch (err) {
      setError('Failed to update product');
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
            <FaShoppingBag className="text-4xl text-indigo-600" />
            <h2 className="text-4xl font-bold text-gray-800">Your Products</h2>
          </motion.div>
          <motion.p
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-gray-600 mb-8 max-w-2xl"
          >
            View and manage all the products you're tracking. Edit or remove items as needed to keep your list up to date.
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

          {products.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-center text-gray-500 bg-white p-8 rounded-xl shadow-lg"
            >
              <FaShoppingBag className="text-5xl text-gray-400 mx-auto mb-4" />
              <p className="text-lg">No products added yet. Start tracking your favorites!</p>
            </motion.div>
          ) : (
            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <AnimatePresence>
                {products.map((product) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <ProductCard
                      product={product}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                    />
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

export default Products;