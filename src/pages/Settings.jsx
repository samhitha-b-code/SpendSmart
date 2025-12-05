import { useState } from 'react';
import { FaMoon, FaSun, FaTrash, FaUser, FaEnvelope, FaInfoCircle, FaSave } from 'react-icons/fa';
import { toast } from 'react-toastify';

const Settings = () => {
  const [userName, setUserName] = useState(localStorage.getItem('userName') || '');
  const userEmail=localStorage.getItem('userEmail') || '';
  

  const handleUpdateProfile = () => {
    if (!userName.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    
    localStorage.setItem('userName', userName);
    localStorage.setItem('userEmail', userEmail);
    toast.success('Profile updated successfully!');
  };





  return (
    <div className="space-y-6 min-h-screen bg-stone-100">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold text-text mb-2">⚙️ Settings</h1>
        <p className="text-gray-600">Manage your app preferences and account</p>
      </div>

      {/* Profile Settings */}
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center">
            <FaUser className="text-white text-xl" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-text">Profile Information</h2>
            <p className="text-gray-600 text-sm">Update your personal details</p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label htmlFor="userName" className="block text-sm font-semibold text-slate-700 mb-2">
              Full Name
            </label>
            <div className="relative">
              <FaUser className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 z-10" />
              <input
                type="text"
                id="userName"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-slate-900"
                placeholder="Enter your name"
              />
            </div>
          </div>

          <div>
            <label htmlFor="userEmail" className="block text-sm font-semibold text-slate-700 mb-2">
              Email Address
            </label>
            <div className="relative">
              <FaEnvelope className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 z-10" />
              <input
                type="email"
                id="userEmail"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 bg-slate-100 border border-slate-300 rounded-lg text-slate-600 cursor-not-allowed"
                placeholder="Enter your email"
                readOnly
              />
            </div>
            <p className="text-xs text-gray-500 mt-2">Email cannot be changed</p>
          </div>

          <button
            onClick={handleUpdateProfile}
            className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-semibold"
          >
            <FaSave /> Save Changes
          </button>
        </div>
      </div>

     
    </div>
  );
};

export default Settings;
