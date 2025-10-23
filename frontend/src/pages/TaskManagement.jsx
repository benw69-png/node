import { useState, useEffect } from 'react';
import { api } from '@/App';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Bell, CheckCircle2, Clock, AlertCircle, ChevronRight, Menu, X, LogOut } from 'lucide-react';

export default function TaskManagement({ user, onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTasks();
    loadNotifications();
    loadUnreadCount();
    
    // Refresh every 30 seconds
    const interval = setInterval(() => {
      loadTasks();
      loadUnreadCount();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const loadTasks = async () => {
    try {
      const res = await api.get('/tasks/my-tasks');
      setTasks(res.data);
    } catch (error) {
      console.error('Failed to load tasks');
    }
  };

  const loadNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data);
    } catch (error) {
      console.error('Failed to load notifications');
    }
  };

  const loadUnreadCount = async () => {
    try {
      const res = await api.get('/notifications/unread-count');
      setUnreadCount(res.data.count);
    } catch (error) {
      console.error('Failed to load unread count');
    }
  };

  const handleChecklistToggle = async (taskId, index, currentChecklist) => {
    const newChecklist = [...currentChecklist];
    newChecklist[index] = !newChecklist[index];
    
    try {
      await api.put(`/tasks/${taskId}/checklist`, newChecklist);
      loadTasks();
      if (selectedTask && selectedTask.id === taskId) {
        setSelectedTask({ ...selectedTask, checklist_completed: newChecklist });
      }
    } catch (error) {
      toast.error('Failed to update checklist');
    }
  };

  const handleCompleteTask = async (taskId) => {
    const task = tasks.find(t => t.id === taskId) || selectedTask;
    
    // Check if all checklist items are completed
    if (task.checklist_items && task.checklist_items.length > 0) {
      const allCompleted = task.checklist_completed.every(item => item === true);
      if (!allCompleted) {
        toast.error('Please complete all checklist items first');
        return;
      }
    }
    
    setLoading(true);
    try {
      await api.post(`/tasks/${taskId}/complete`);
      toast.success('Task completed! Next task has been assigned.');
      setShowTaskDialog(false);
      setSelectedTask(null);
      loadTasks();
      loadNotifications();
      loadUnreadCount();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to complete task');
    }
    setLoading(false);
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.read) {
      await api.put(`/notifications/${notification.id}/read`);
      loadNotifications();
      loadUnreadCount();
    }
    setShowNotifications(false);
  };

  const pendingTasks = tasks.filter(t => t.status === 'pending');
  const completedTasks = tasks.filter(t => t.status === 'completed');
  
  const getTaskStatusColor = (task) => {
    if (task.status === 'completed') return 'bg-green-100 text-green-800';
    if (!task.due_date) return 'bg-blue-100 text-blue-800';
    
    const dueDate = new Date(task.due_date);
    const today = new Date();
    const daysUntilDue = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
    
    if (daysUntilDue < 0) return 'bg-red-100 text-red-800';
    if (daysUntilDue <= 2) return 'bg-orange-100 text-orange-800';
    return 'bg-blue-100 text-blue-800';
  };

  const getTaskIcon = (task) => {
    if (task.status === 'completed') return <CheckCircle2 className="w-5 h-5 text-green-600" />;
    if (!task.due_date) return <Clock className="w-5 h-5 text-blue-600" />;
    
    const dueDate = new Date(task.due_date);
    const today = new Date();
    const daysUntilDue = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
    
    if (daysUntilDue < 0) return <AlertCircle className="w-5 h-5 text-red-600" />;
    return <Clock className="w-5 h-5 text-blue-600" />;
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile Menu Button */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-slate-900 text-white rounded-lg"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        data-testid="mobile-menu-button"
      >
        {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Sidebar */}
      <div className={`sidebar ${sidebarOpen ? 'w-64' : ''} lg:block ${!sidebarOpen && 'hidden lg:block'}`}>
        <div className="p-6 border-b border-slate-700">
          <h1 className="text-2xl font-bold text-white">ClickHome</h1>
          <p className="text-slate-400 text-sm mt-1">Task Management</p>
        </div>
        <nav className="p-4">
          <a href="/" className="sidebar-item" data-testid="nav-dashboard">
            Dashboard
          </a>
          <a href="/tasks" className="sidebar-item active" data-testid="nav-tasks">
            My Tasks
          </a>
          {user.role === 'admin' && (
            <>
              <a href="/projects" className="sidebar-item" data-testid="nav-projects">
                Onsite Projects
              </a>
              <a href="/crm" className="sidebar-item" data-testid="nav-crm">
                CRM & Leads
              </a>
            </>
          )}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-700">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
              {user.name.charAt(0)}
            </div>
            <div className="flex-1">
              <div className="text-white font-medium text-sm">{user.name}</div>
              <div className="text-slate-400 text-xs capitalize">{user.role}</div>
            </div>
          </div>
          <Button
            onClick={onLogout}
            variant="outline"
            className="w-full text-slate-300 border-slate-600 hover:bg-slate-700"
            data-testid="logout-button"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        {/* Header with Notifications */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="tasks-title">My Tasks</h1>
            <p className="text-slate-600">Manage and complete your assigned tasks</p>
          </div>
          <div className="relative">
            <Button
              variant="outline"
              className="relative"
              onClick={() => setShowNotifications(!showNotifications)}
              data-testid="notifications-button"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Button>
            
            {showNotifications && (
              <div className="absolute right-0 top-12 w-96 bg-white rounded-lg shadow-xl border border-slate-200 z-50 max-h-96 overflow-y-auto">
                <div className="p-4 border-b border-slate-200">
                  <h3 className="font-semibold text-slate-900">Notifications</h3>
                </div>
                <div data-testid="notifications-list">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-center text-slate-500">No notifications</p>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        className={`p-4 border-b border-slate-100 hover:bg-slate-50 cursor-pointer ${
                          notif.read ? 'opacity-60' : ''
                        }`}
                        onClick={() => handleNotificationClick(notif)}
                        data-testid={`notification-${notif.id}`}
                      >
                        <div className="flex items-start gap-3">
                          <Bell className="w-4 h-4 text-blue-600 mt-1" />
                          <div className="flex-1">
                            <h4 className="font-semibold text-sm text-slate-900">{notif.title}</h4>
                            <p className="text-sm text-slate-600 mt-1">{notif.message}</p>
                            <p className="text-xs text-slate-400 mt-1">
                              {new Date(notif.created_at).toLocaleString()}
                            </p>
                          </div>
                          {!notif.read && <div className="w-2 h-2 bg-blue-600 rounded-full"></div>}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-bold text-slate-900">{pendingTasks.length}</div>
                <div className="text-slate-600 text-sm mt-1">Pending Tasks</div>
              </div>
              <Clock className="w-12 h-12 text-blue-600 opacity-20" />
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-bold text-slate-900">{completedTasks.length}</div>
                <div className="text-slate-600 text-sm mt-1">Completed Tasks</div>
              </div>
              <CheckCircle2 className="w-12 h-12 text-green-600 opacity-20" />
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-3xl font-bold text-slate-900">
                  {tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0}%
                </div>
                <div className="text-slate-600 text-sm mt-1">Completion Rate</div>
              </div>
              <Progress value={tasks.length > 0 ? (completedTasks.length / tasks.length) * 100 : 0} className="w-12" />
            </div>
          </div>
        </div>

        {/* Pending Tasks */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
          <h2 className="text-xl font-bold text-slate-900 mb-4">Pending Tasks</h2>
          <div className="space-y-3" data-testid="pending-tasks-list">
            {pendingTasks.length === 0 ? (
              <p className="text-center py-8 text-slate-500">No pending tasks. Great job!</p>
            ) : (
              pendingTasks.map((task) => {
                const checklistProgress = task.checklist_items?.length > 0
                  ? (task.checklist_completed.filter(Boolean).length / task.checklist_items.length) * 100
                  : 100;
                
                return (
                  <div
                    key={task.id}
                    className="border border-slate-200 rounded-lg p-4 hover:border-blue-500 cursor-pointer transition-all"
                    onClick={() => {
                      setSelectedTask(task);
                      setShowTaskDialog(true);
                    }}
                    data-testid={`task-${task.id}`}
                  >
                    <div className="flex items-start gap-4">
                      {getTaskIcon(task)}
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h3 className="font-semibold text-slate-900">{task.name}</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge className={`text-xs ${getTaskStatusColor(task)}`}>
                                {task.category}
                              </Badge>
                              <span className="text-xs text-slate-500">{task.department}</span>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            Step {task.sequence}
                          </Badge>
                        </div>
                        
                        {task.due_date && (
                          <p className="text-sm text-slate-600 mb-2">
                            Due: {new Date(task.due_date).toLocaleDateString()}
                          </p>
                        )}
                        
                        {task.checklist_items && task.checklist_items.length > 0 && (
                          <div className="mt-3">
                            <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                              <span>Checklist Progress</span>
                              <span>{task.checklist_completed.filter(Boolean).length} / {task.checklist_items.length}</span>
                            </div>
                            <Progress value={checklistProgress} className="h-2" />
                          </div>
                        )}
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Completed Tasks */}
        {completedTasks.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Completed Tasks</h2>
            <div className="space-y-3" data-testid="completed-tasks-list">
              {completedTasks.slice(0, 10).map((task) => (
                <div
                  key={task.id}
                  className="border border-slate-200 rounded-lg p-4 opacity-60"
                  data-testid={`completed-task-${task.id}`}
                >
                  <div className="flex items-start gap-4">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-900">{task.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge className="text-xs bg-green-100 text-green-800">
                          Completed
                        </Badge>
                        <span className="text-xs text-slate-500">
                          {new Date(task.completed_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Task Detail Dialog */}
      <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedTask && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedTask.name}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm text-slate-600 mb-1">Category</div>
                    <Badge className={getTaskStatusColor(selectedTask)}>
                      {selectedTask.category}
                    </Badge>
                  </div>
                  <div>
                    <div className="text-sm text-slate-600 mb-1">Department</div>
                    <div className="font-semibold">{selectedTask.department}</div>
                  </div>
                  <div>
                    <div className="text-sm text-slate-600 mb-1">Sequence</div>
                    <div className="font-semibold">Step {selectedTask.sequence}</div>
                  </div>
                  {selectedTask.due_date && (
                    <div>
                      <div className="text-sm text-slate-600 mb-1">Due Date</div>
                      <div className="font-semibold">
                        {new Date(selectedTask.due_date).toLocaleDateString()}
                      </div>
                    </div>
                  )}
                </div>

                {selectedTask.checklist_items && selectedTask.checklist_items.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-3">Checklist Items</h3>
                    <div className="space-y-3" data-testid="task-checklist">
                      {selectedTask.checklist_items.map((item, index) => (
                        <div key={index} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                          <Checkbox
                            checked={selectedTask.checklist_completed[index]}
                            onCheckedChange={() =>
                              handleChecklistToggle(
                                selectedTask.id,
                                index,
                                selectedTask.checklist_completed
                              )
                            }
                            data-testid={`checklist-item-${index}`}
                          />
                          <label className="flex-1 text-sm text-slate-700 cursor-pointer">
                            {item}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <Button
                    onClick={() => handleCompleteTask(selectedTask.id)}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    disabled={loading}
                    data-testid="complete-task-button"
                  >
                    {loading ? 'Completing...' : 'Mark as Complete'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setShowTaskDialog(false)}
                    data-testid="cancel-button"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}