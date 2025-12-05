import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FaHome, FaMoneyBillWave, FaChartPie, FaChartBar, FaTags, FaSignOutAlt, FaUser, FaPiggyBank, FaCog } from 'react-icons/fa';
import { toast } from 'react-toastify';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const navLinks = [
    { path: '/', label: 'Dashboard', icon: FaHome },
    { path: '/transactions', label: 'Transactions', icon: FaMoneyBillWave },
    { path: '/budget', label: 'Budget', icon: FaChartPie },
    { path: '/savings', label: 'Savings Goals', icon: FaPiggyBank },
    { path: '/settings', label: 'Settings', icon: FaCog },
  ];

  const isActive = (path) => {
    return location.pathname === path;
  };

  const handleLogout = () => {
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    toast.success('Logged out successfully!');
    navigate('/signin');
  };

  const userName = localStorage.getItem('userName') || 'User';

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-stone-50 border-r border-stone-300 shadow-lg flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-stone-300">
        <Link to="/" className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center shadow-lg">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
          </div>
          <span className="text-xl font-bold text-slate-900">
            SpendSmart
          </span>
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        {navLinks.map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.path}
              to={link.path}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                isActive(link.path)
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="text-lg" />
              <span className="font-medium">{link.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User Profile & Logout */}
      <div className="p-4 border-t border-slate-200 space-y-3">
        <div className="flex items-center space-x-3 px-4 py-3 bg-slate-100 rounded-lg">
          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
            <FaUser className="text-white text-sm" />
          </div>
          <span className="text-sm font-medium text-slate-900">{userName}</span>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all duration-200 shadow-sm"
        >
          <FaSignOutAlt />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
