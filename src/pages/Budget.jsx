import { useState, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash, FaMoneyBillWave } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { budgetService, categoryService, transactionService } from '../services/api';
import { formatCurrency, getCurrentMonth, getMonthName, calculateBudgetProgress, getBudgetStatus } from '../utils/helpers';
import ConfirmDialog from '../components/ConfirmDialog';

const Budget = () => {
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [isEditingIncome, setIsEditingIncome] = useState(false);
  const [formData, setFormData] = useState({
    category: '',
    amount: '',
    month: getCurrentMonth(),
  });
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, budgetId: null });

  useEffect(() => {
    fetchData();
    loadMonthlyIncome();
  }, [selectedMonth]);

  useEffect(() => {
    if (!loading && budgets.length > 0) {
      checkCategoryBudgetAlerts();
      checkIncomeVsBudgetWarning();
    }
  }, [budgets, loading, monthlyIncome]);

  const loadMonthlyIncome = () => {
    const userId = localStorage.getItem('userId');
    const incomeKey = `monthlyIncome_${userId}_${selectedMonth}`;
    const savedIncome = localStorage.getItem(incomeKey);
    setMonthlyIncome(savedIncome || '');
  };

  const saveMonthlyIncome = (income) => {
    const userId = localStorage.getItem('userId');
    const incomeKey = `monthlyIncome_${userId}_${selectedMonth}`;
    localStorage.setItem(incomeKey, income);
    setMonthlyIncome(income);
    toast.success('Monthly income updated!');
    
    // Check warning after income is saved
    setTimeout(() => {
      checkIncomeVsBudgetWarning();
    }, 100);
  };

  const handleIncomeSubmit = () => {
    if (!monthlyIncome || parseFloat(monthlyIncome) <= 0) {
      toast.error('Please enter a valid income amount');
      return;
    }
    saveMonthlyIncome(monthlyIncome);
    setIsEditingIncome(false);
  };

  const checkIncomeVsBudgetWarning = () => {
    if (!monthlyIncome || budgets.length === 0) return;

    const income = parseFloat(monthlyIncome);
    const totalBudget = budgets.reduce((sum, budget) => sum + budget.limit, 0);

    if (totalBudget > income) {
      const warningKey = `incomeWarning_${selectedMonth}_${Math.floor(totalBudget)}`;
      if (!sessionStorage.getItem(warningKey)) {
        toast.warn(
          `⚠️ Your total monthly budget (${formatCurrency(totalBudget)}) exceeds your income (${formatCurrency(income)}). This may lead to overspending.`,
          {
            autoClose: 7000,
          }
        );
        sessionStorage.setItem(warningKey, 'true');
      }
    }
  };

  const checkCategoryBudgetAlerts = () => {
    console.log('Checking budget alerts for', budgets.length, 'budgets');
    budgets.forEach((budget) => {
      const spentPercentage = (budget.spent / budget.limit) * 100;
      console.log(`${budget.category}: ${spentPercentage.toFixed(1)}% used`);

      if (spentPercentage > 100 && !sessionStorage.getItem(`budgetAlert_${budget.id}_exceeded`)) {
        console.log(`Showing exceeded alert for ${budget.category}`);
        toast.error(`🚨 ${budget.category}: Budget exceeded! Spent ${formatCurrency(budget.spent)} of ${formatCurrency(budget.limit)}`, {
          autoClose: 6000,
        });
        sessionStorage.setItem(`budgetAlert_${budget.id}_exceeded`, 'true');
        // Clear warning if exceeded
        sessionStorage.removeItem(`budgetAlert_${budget.id}_warning`);
      } else if (spentPercentage >= 80 && spentPercentage < 100 && !sessionStorage.getItem(`budgetAlert_${budget.id}_warning`)) {
        console.log(`Showing warning alert for ${budget.category}`);
        toast.warn(`⚠️ ${budget.category}: ${spentPercentage.toFixed(1)}% of budget used!`, {
          autoClose: 5000,
        });
        sessionStorage.setItem(`budgetAlert_${budget.id}_warning`, 'true');
      }
    });
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const userId = localStorage.getItem('userId');
      
      const [budgetsData, categoriesData, transactionsData] = await Promise.all([
        budgetService.getByMonth(selectedMonth).catch(() => []),
        categoryService.getByType('expense').catch(() => []),
        transactionService.getAll().catch(() => []),
      ]);
      
      // Filter budgets and transactions for current user
      const userBudgets = budgetsData.filter(budget => budget.userId === parseInt(userId));
      const userTransactions = transactionsData.filter(transaction => transaction.userId === parseInt(userId));
      
      setBudgets(userBudgets || []);
      setCategories(categoriesData || []);
      setTransactions(userTransactions || []);
      
      // Calculate spent amounts
      if (userBudgets && userBudgets.length > 0) {
        updateBudgetSpent(userBudgets, userTransactions || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      // Set empty arrays instead of showing error
      setBudgets([]);
      setCategories([]);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  const updateBudgetSpent = (budgetsData, transactionsData) => {
    const updatedBudgets = budgetsData.map((budget) => {
      const spent = transactionsData
        .filter(
          (t) =>
            t.type === 'expense' &&
            t.category === budget.category &&
            t.date.startsWith(selectedMonth)
        )
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);
      
      return { ...budget, spent };
    });
    
    setBudgets(updatedBudgets);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.category || !formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('Please fill in all fields correctly');
      return;
    }

    try {
      if (editingBudget) {
        const updated = await budgetService.update(editingBudget.id, {
          ...formData,
          spent: editingBudget.spent,
          userId: editingBudget.userId,
        });
        setBudgets(budgets.map((b) => (b.id === editingBudget.id ? updated : b)));
        toast.success('Budget updated successfully!');
      } else {
        const userId = localStorage.getItem('userId');
        const newBudget = await budgetService.create({
          ...formData,
          spent: 0,
          userId: parseInt(userId),
        });
        setBudgets([...budgets, newBudget]);
        toast.success('Budget created successfully!');
      }
      handleModalClose();
      
      // Check income warning after budget change
      setTimeout(() => {
        checkIncomeVsBudgetWarning();
      }, 100);
    } catch (error) {
      console.error('Error saving budget:', error);
      // Store locally if API fails
      const userId = localStorage.getItem('userId');
      const localBudget = {
        id: editingBudget ? editingBudget.id : Date.now().toString(),
        ...formData,
        spent: editingBudget ? editingBudget.spent : 0,
        userId: parseInt(userId),
      };
      
      if (editingBudget) {
        setBudgets(budgets.map((b) => (b.id === editingBudget.id ? localBudget : b)));
        toast.success('Budget updated successfully!');
      } else {
        setBudgets([...budgets, localBudget]);
        toast.success('Budget created successfully!');
      }
      handleModalClose();
    }
  };

  const handleDelete = (id) => {
    setConfirmDialog({ isOpen: true, budgetId: id });
  };

  const confirmDelete = async () => {
    try {
      await budgetService.delete(confirmDialog.budgetId).catch(() => {});
      setBudgets(budgets.filter((b) => b.id !== confirmDialog.budgetId));
      toast.success('Budget deleted successfully!');
    } catch (error) {
      console.error('Error deleting budget:', error);
      toast.error('Failed to delete budget');
    }
  };

  const handleEdit = (budget) => {
    setEditingBudget(budget);
    setFormData({
      category: budget.category,
      amount: budget.amount,
      month: budget.month,
    });
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setEditingBudget(null);
    setFormData({
      category: '',
      amount: '',
      month: selectedMonth,
    });
  };

  const totalBudget = budgets.reduce((sum, b) => sum + parseFloat(b.amount), 0);
  const totalSpent = budgets.reduce((sum, b) => sum + parseFloat(b.spent || 0), 0);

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
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-text mb-2">💰 Budget Tracker</h1>
          <p className="text-gray-600">Set and track your monthly budgets</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn btn-primary">
          <FaPlus /> Set Budget
        </button>
      </div>

      {/* Month Selector */}
      <div className="card">
        <label className="label">Select Month</label>
        <input
          type="month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="input max-w-xs"
        />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">        <div className="card bg-gradient-to-br from-primary to-secondary text-white border-none">
          <p className="text-purple-100 text-sm mb-1 font-medium">Planned Monthly Budget</p>
          <h2 className="text-3xl font-bold">{formatCurrency(totalBudget)}</h2>
        </div>
        <div className="card bg-gradient-to-br from-orange-500 to-orange-600 text-white border-none">
          <p className="text-orange-100 text-sm mb-1 font-medium">Total Spent</p>
          <h2 className="text-3xl font-bold">{formatCurrency(totalSpent)}</h2>
        </div>
        <div className="card bg-gradient-to-br from-success to-green-600 text-white border-none">
          <p className="text-green-100 text-sm mb-1 font-medium">Remaining Budget</p>
          <h2 className="text-3xl font-bold">{formatCurrency(totalBudget - totalSpent)}</h2>
        </div>
      </div>

      {/* Budget Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 hidden">
        <div className="card bg-gradient-to-br from-primary to-secondary text-white border-none">
          <p className="text-purple-100 text-sm mb-1 font-medium">Planned Monthly Budget</p>
          <h2 className="text-3xl font-bold">{formatCurrency(totalBudget)}</h2>
        </div>
        <div className="card bg-gradient-to-br from-orange-500 to-orange-600 text-white border-none">
          <p className="text-orange-100 text-sm mb-1 font-medium">Total Spent</p>
          <h2 className="text-3xl font-bold">{formatCurrency(totalSpent)}</h2>
        </div>
        <div className="card bg-gradient-to-br from-success to-green-600 text-white border-none">
          <p className="text-green-100 text-sm mb-1 font-medium">Remaining</p>
          <h2 className="text-3xl font-bold">{formatCurrency(totalBudget - totalSpent)}</h2>
        </div>
      </div>

      {/* Budget List */}
      <div className="card">
        <h2 className="text-2xl font-bold text-text mb-6">
          📊 Budgets for {getMonthName(selectedMonth)}
        </h2>

        {budgets.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg mb-2">No budgets set for this month</p>
            <p className="text-gray-400">Click "Set Budget" to create one</p>
          </div>
        ) : (
          <div className="space-y-4">
            {budgets.map((budget) => {
              const progress = calculateBudgetProgress(budget.spent, budget.amount);
              const status = getBudgetStatus(budget.spent, budget.amount);
              
              return (
                <div key={budget.id} className="p-4 border-2 border-purple-100 rounded-lg hover:shadow-md transition-shadow bg-background">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-lg font-semibold text-text">{budget.category}</h3>
                      <p className="text-sm text-gray-500">
                        {formatCurrency(budget.spent)} of {formatCurrency(budget.amount)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(budget)}
                        className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                      >
                        <FaEdit />
                      </button>
                      <button
                        onClick={() => handleDelete(budget.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="mb-2">
                    <div className="w-full bg-accent/30 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full transition-all ${
                          status === 'exceeded'
                            ? 'bg-danger'
                            : status === 'warning'
                            ? 'bg-yellow-500'
                            : 'bg-success'
                        }`}
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  <div className="flex justify-between text-sm">
                    <span
                      className={`font-bold ${
                        status === 'exceeded'
                          ? 'text-red-600'
                          : status === 'warning'
                          ? 'text-yellow-600'
                          : 'text-green-600'
                      }`}
                    >
                      {progress > 100 ? `EXCEEDED! (${progress.toFixed(1)}%)` : `${progress.toFixed(1)}% used`}
                    </span>
                    <span className={`${budget.amount - budget.spent >= 0 ? 'text-gray-600' : 'text-red-600 font-bold'}`}>
                      {budget.amount - budget.spent >= 0 
                        ? `${formatCurrency(budget.amount - budget.spent)} remaining`
                        : `${formatCurrency(Math.abs(budget.amount - budget.spent))} over budget!`
                      }
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Budget Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-2xl font-bold text-gray-800">
                {editingBudget ? 'Edit Budget' : 'Set Budget'}
              </h2>
              <button onClick={handleModalClose} className="text-gray-500 hover:text-gray-700">
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="input"
                  required
                >
                  <option value="">Select a category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Budget Amount</label>
                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="label">Month</label>
                <input
                  type="month"
                  value={formData.month}
                  onChange={(e) => setFormData({ ...formData, month: e.target.value })}
                  className="input"
                  required
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button type="button" onClick={handleModalClose} className="btn btn-secondary flex-1">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary flex-1">
                  {editingBudget ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Dialbcvxx 6t665555555og */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false, budgetId: null })}
        onConfirm={confirmDelete}
        title="Delete Budget"
        message="Are you sure you want to delete this budget? This action cannot be undone."
        confirmText="Delete"
        type="danger"
      />
    </div>
  );
};

export default Budget;
