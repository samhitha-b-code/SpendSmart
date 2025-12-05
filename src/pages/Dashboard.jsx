import { useState, useEffect } from 'react';
import { FaWallet, FaArrowUp, FaArrowDown, FaChartLine, FaEdit, FaSave } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { transactionService } from '../services/api';
import { formatCurrency, calculateTotal, getCurrentMonth, getMonthlyTransactions } from '../utils/helpers';
import TransactionCard from '../components/TransactionCard';

const Dashboard = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
  });

  useEffect(() => {
    fetchTransactions();
    checkMonthlyReminder();
    
    // Set up interval to refresh data every 3 seconds
    const interval = setInterval(() => {
      fetchTransactions();
    }, 3000);
    
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!loading) {
      checkBudgetAlerts();
    }
  }, [stats, loading]);

  const checkMonthlyReminder = () => {
    const today = new Date();
    const dayOfMonth = today.getDate();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const reminderKey = `budgetReminder_${currentYear}_${currentMonth}`;
    const hasShownReminder = localStorage.getItem(reminderKey);

    if (dayOfMonth === 1 && !hasShownReminder) {
      toast.info('📅 New month! Don\'t forget to set your monthly budgets.', {
        autoClose: 5000,
        position: 'top-center',
      });
      localStorage.setItem(reminderKey, 'true');
    }
  };

  const checkBudgetAlerts = async () => {
    try {
      const userId = localStorage.getItem('userId');
      const currentMonth = getCurrentMonth();
      
      // Fetch budgets
      const budgetsResponse = await fetch(`http://localhost:3001/budgets?month=${currentMonth}`);
      const allBudgets = await budgetsResponse.json();
      const userBudgets = allBudgets.filter(budget => budget.userId === parseInt(userId));

      if (userBudgets.length === 0) return;

      // Calculate total budget
      const totalBudget = userBudgets.reduce((sum, budget) => sum + budget.limit, 0);
      const spentPercentage = (stats.totalExpense / totalBudget) * 100;

      // Dashboard-level alerts
      if (spentPercentage > 100) {
        toast.error(` You've exceeded your total monthly budget by ${formatCurrency(stats.totalExpense - totalBudget)}!`, {
          autoClose: 6000,
        });
      } else if (spentPercentage > 90) {
        toast.warn(` Warning: You've used ${spentPercentage.toFixed(1)}% of your monthly budget!`, {
          autoClose: 5000,
        });
      }
    } catch (error) {
      console.error('Error checking budget alerts:', error);
    }
  };

  const fetchTransactions = async () => {
    try {
      const userId = localStorage.getItem('userId');
      
      // Fetch only transactions for the current user
      const data = await transactionService.getAll().catch(() => []);
      const userTransactions = data.filter(transaction => transaction.userId === parseInt(userId));
      
      setTransactions(userTransactions || []);
      calculateStats(userTransactions || []);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      setTransactions([]);
      calculateStats([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data) => {
    const currentMonth = getCurrentMonth();
    const monthlyTransactions = getMonthlyTransactions(data, currentMonth);
    
    const totalIncome = calculateTotal(monthlyTransactions, 'income');
    const totalExpense = calculateTotal(monthlyTransactions, 'expense');
    const balance = totalIncome - totalExpense;

    setStats({ totalIncome, totalExpense, balance });
  };

  const recentTransactions = transactions.slice(0, 5);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 min-h-screen bg-stone-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-purple-500 rounded-2xl shadow-lg p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">Welcome back, {localStorage.getItem('userName') || 'User'}! 👋</h1>
            <p className="text-purple-100 text-lg">Here's your financial overview for {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
          </div>
          <div className="hidden md:block">
            <div className="bg-white/20 backdrop-blur-sm rounded-xl p-4">
              <div className="text-5xl">💰</div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Income */}
        <div className="rounded-2xl shadow-lg border border-stone-300 p-6 hover:shadow-2xl hover:scale-105 transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-slate-500 text-sm mb-2 font-medium uppercase tracking-wide">Monthly Income</p>
              <h2 className="text-4xl font-bold text-slate-900">{formatCurrency(stats.totalIncome)}</h2>
            </div>
            <div className="bg-gradient-to-br from-green-400 to-green-600 p-4 rounded-2xl shadow-lg">
              <FaArrowUp size={28} className="text-white" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <p className="text-slate-600 text-sm font-medium">From income transactions</p>
          </div>
        </div>

        {/* Total Expense */}
        <div className="rounded-2xl shadow-lg border border-stone-300 p-6 hover:shadow-2xl hover:scale-105 transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-slate-500 text-sm mb-2 font-medium uppercase tracking-wide">Monthly Expenses</p>
              <h2 className="text-4xl font-bold text-slate-900">{formatCurrency(stats.totalExpense)}</h2>
            </div>
            <div className="bg-gradient-to-br from-red-400 to-red-600 p-4 rounded-2xl shadow-lg">
              <FaArrowDown size={28} className="text-white" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
            <p className="text-slate-600 text-sm font-medium">This month</p>
          </div>
        </div>

        {/* Balance / Remaining Income */}
        <div className="rounded-2xl shadow-lg border border-stone-300 p-6 hover:shadow-2xl hover:scale-105 transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-slate-500 text-sm mb-2 font-medium uppercase tracking-wide">Balance Remaining</p>
              <h2 className={`text-4xl font-bold ${stats.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(stats.balance)}
              </h2>
            </div>
            <div className={`bg-gradient-to-br ${stats.balance >= 0 ? 'from-green-400 to-green-600' : 'from-red-400 to-red-600'} p-4 rounded-2xl shadow-lg`}>
              <FaWallet size={28} className="text-white" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 ${stats.balance >= 0 ? 'bg-green-500' : 'bg-red-500'} rounded-full animate-pulse`}></div>
            <p className="text-slate-600 text-sm font-medium">
              Income - Expenses
            </p>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="rounded-2xl shadow-lg border border-stone-300 p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
            <div className="bg-purple-100 p-2 rounded-lg">
              <FaChartLine className="text-purple-600 text-xl" />
            </div>
            Recent Transactions
          </h2>
          <a href="/transactions" className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-semibold text-sm transition-all shadow-md hover:shadow-lg">
            View All →
          </a>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="text-center py-16 bg-stone-200 rounded-xl">
            <div className="text-6xl mb-4">📊</div>
            <p className="text-slate-700 text-xl font-semibold mb-2">No transactions yet</p>
            <p className="text-slate-500 mb-6">Start tracking your expenses to see insights here</p>
            <a href="/transactions" className="inline-block px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-semibold transition-all shadow-md hover:shadow-lg">
              Add Transaction
            </a>
          </div>
        ) : (
          <div className="space-y-4">
            {recentTransactions.map((transaction) => (
              <TransactionCard
                key={transaction.id}
                transaction={transaction}
                onEdit={() => {}}
                onDelete={() => {}}
              />
            ))}
          </div>
        )}
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl shadow-lg border border-stone-300 p-8">
          <h3 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-3">
            <div className="bg-purple-100 p-2 rounded-lg">
              <span className="text-2xl">📊</span>
            </div>
            Monthly Summary
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-5 bg-stone-200 rounded-xl border border-stone-300 hover:shadow-md transition-all">
              <span className="text-slate-700 font-semibold">Total Transactions</span>
              <span className="font-bold text-purple-600 text-2xl">{transactions.length}</span>
            </div>
            <div className="flex justify-between items-center p-5 bg-stone-200 rounded-xl border border-stone-300 hover:shadow-md transition-all">
              <span className="text-slate-700 font-semibold">Average Expense</span>
              <span className="font-bold text-green-600 text-2xl">
                {stats.totalExpense > 0
                  ? formatCurrency(stats.totalExpense / transactions.filter(t => t.type === 'expense').length || 0)
                  : formatCurrency(0)}
              </span>
            </div>
            <div className="flex justify-between items-center p-5 bg-stone-200 rounded-xl border border-stone-300 hover:shadow-md transition-all">
              <span className="text-slate-700 font-semibold">Savings Rate</span>
              <span className="font-bold text-purple-600 text-2xl">
                {stats.totalIncome > 0
                  ? `${((stats.balance / stats.totalIncome) * 100).toFixed(1)}%`
                  : '0%'}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl shadow-lg border border-stone-300 p-8">
          <h3 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-3">
            <div className="bg-green-100 p-2 rounded-lg">
              <span className="text-2xl">💪</span>
            </div>
            Financial Health
          </h3>
          <div className="space-y-6">
            <div>
              <div className="flex justify-between text-base mb-3">
                <span className="text-slate-700 font-semibold">Expense Ratio</span>
                <span className="font-bold text-purple-600 text-lg">
                  {stats.totalIncome > 0
                    ? `${((stats.totalExpense / stats.totalIncome) * 100).toFixed(1)}%`
                    : '0%'}
                </span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-4 shadow-inner">
                <div
                  className={`h-4 rounded-full transition-all duration-500 ${
                    (stats.totalExpense / stats.totalIncome) * 100 > 80
                      ? 'bg-gradient-to-r from-red-500 to-red-600'
                      : (stats.totalExpense / stats.totalIncome) * 100 > 60
                      ? 'bg-gradient-to-r from-yellow-500 to-yellow-600'
                      : 'bg-gradient-to-r from-green-500 to-green-600'
                  }`}
                  style={{
                    width: `${Math.min((stats.totalExpense / stats.totalIncome) * 100, 100)}%`,
                  }}
                ></div>
              </div>
            </div>
            <div className="p-5 bg-stone-200 border-l-4 border-purple-600 rounded-xl shadow-sm">
              <p className="text-base text-slate-800 font-semibold leading-relaxed">
                {stats.balance >= 0
                  ? '✨ Great job! You have a positive balance this month.'
                  : '⚠️ Your expenses exceed your income. Consider reviewing your budget.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
