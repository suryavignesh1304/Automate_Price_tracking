import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { RootState } from '../redux/store';
import Sidebar from '../components/Sidebar';
import ProductCard from '../components/ProductCard';
import { motion, AnimatePresence } from 'framer-motion';
import { FaPlus, FaExclamationCircle, FaShoppingBag, FaCheckCircle } from 'react-icons/fa';
import Loading from '../components/Loading';

const Home: React.FC = () => {
  const [productName, setProductName] = useState('');
  const [productUrl, setProductUrl] = useState('');
  const [desiredPrice, setDesiredPrice] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const token = useSelector((state: RootState) => state.user.token);

  interface Product {
    id: number;
    product_name: string;
    product_url: string;
    current_price: number | null;
    desired_price: number;
  }

  const [products, setProducts] = useState<Product[]>([]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Input validation
    if (!productName.trim()) {
      setError('Product name is required');
      return;
    }
    if (!productUrl.trim() || !/^https?:\/\/.+/.test(productUrl)) {
      setError('Valid product URL is required');
      return;
    }
    const price = parseFloat(desiredPrice);
    if (isNaN(price) || price <= 0) {
      setError('Valid desired price is required');
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post(
        'http://localhost:8000/products',
        {
          product_name: productName,
          product_url: productUrl,
          desired_price: price,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setProducts([...products, response.data]);
      setProductName('');
      setProductUrl('');
      setDesiredPrice('');
      setSuccess('Product added successfully!');
      setTimeout(() => setSuccess(''), 3000); // Clear success message after 3 seconds
    } catch (err) {
      setError('Failed to add product');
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
          {/* <motion.div
            className="absolute inset-0 opacity-10"
            animate={{
              background: [
                'radial-gradient(circle, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 70%)',
                'radial-gradient(circle, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 70%)',
              ],
            }}
            transition={{ duration: 5, repeat: Infinity, repeatType: 'reverse' }}
          /> */}

          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex items-center space-x-3 mb-6"
          >
            <FaShoppingBag className="text-4xl text-indigo-600" />
            <h2 className="text-4xl font-bold text-gray-800">Track Your Products</h2>
          </motion.div>
          <motion.p
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-gray-600 mb-8 max-w-2xl"
          >
            Add products to monitor their prices and receive alerts when they reach your desired price. Stay on top of the best deals!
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
            {success && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-6 p-4 bg-green-100 text-green-700 rounded-lg flex items-center"
              >
                <FaCheckCircle className="mr-2" />
                {success}
              </motion.div>
            )}
          </AnimatePresence>

          <motion.form
            onSubmit={handleSubmit}
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mb-12 bg-white p-6 rounded-xl shadow-lg"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
                <div className="relative">
                  <FaShoppingBag className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    className="w-full pl-10 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                    placeholder="Enter product name"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product URL</label>
                <div className="relative">
                  <FaShoppingBag className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="url"
                    value={productUrl}
                    onChange={(e) => setProductUrl(e.target.value)}
                    className="w-full pl-10 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                    placeholder="Enter product URL"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Desired Price</label>
                <div className="relative">
                  <FaShoppingBag className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="number"
                    value={desiredPrice}
                    onChange={(e) => setDesiredPrice(e.target.value)}
                    className="w-full pl-10 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                    placeholder="Enter desired price"
                    required
                  />
                </div>
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              type="submit"
              className="cursor-pointer mt-6 flex items-center bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition shadow-md text-lg font-semibold"
            >
              <FaPlus className="mr-2 " />
              Add Product
            </motion.button>
          </motion.form>

          <motion.h2
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-3xl font-bold text-gray-800 mb-6"
          >
            Your Products
          </motion.h2>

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
        </motion.div>
      </div>
    </>
  );
};

export default Home;