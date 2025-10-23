import { useState, useEffect } from 'react';
import { api } from '@/App';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { LayoutDashboard, FolderKanban, TrendingUp, LogOut, Menu, X, HardHat, Briefcase, FileText, ArrowLeft, CheckCircle2, Circle, Clock, Calendar as CalendarIcon, Edit, Save } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function PresiteJobDetails({ user, onLogout }) {
  const navigate = useNavigate();
  const { jobId } = useParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskDates, setTaskDates] = useState({});
  const [editingJob, setEditingJob] = useState(false);
  const [editedJobData, setEditedJobData] = useState({});
  const [showOtherRep, setShowOtherRep] = useState(false);

  const salesReps = [
    'Neil Doran',
    'Ben White',
    'Matt Alban',
    'Paul Colangelo',
    'Yvonne Treasure',
    'Other'
  ];

  useEffect(() => {
    loadJob();
  }, [jobId]);

  const loadJob = async () => {
    try {
      const response = await api.get(`/presite-jobs/${jobId}`);
      setJob(response.data);
      
      // Initialize task dates from existing data
      const dates = {};
      response.data.tasks.forEach(task => {
        if (task.completed_date) {
          dates[task.id] = task.completed_date;
        }
      });
      setTaskDates(dates);
    } catch (error) {
      toast.error('Failed to load job details');
      navigate('/presite');
    } finally {
      setLoading(false);
    }
  };

  const handleTaskDateChange = (taskId, date) => {
    setTaskDates(prev => ({
      ...prev,
      [taskId]: date
    }));
  };

  const handleTaskStatusChange = async (taskId, newStatus) => {
    try {
      const completedDate = newStatus === 'completed' 
        ? (taskDates[taskId] || new Date().toISOString().split('T')[0])
        : null;
        
      await api.put(`/presite-jobs/${jobId}/tasks/${taskId}`, {
        status: newStatus,
        completed_date: completedDate
      });
      toast.success('Task updated successfully');
      setEditingTaskId(null);
      loadJob(); // Reload to see auto-progression
    } catch (error) {
      toast.error('Failed to update task');
    }
  };

  const handleEditJob = () => {
    setEditingJob(true);
    setEditedJobData({
      job_no: job.job_no,
      client_name: job.client_name,
      site_address: job.site_address,
      rep: job.rep,
      ppa_signed_date: job.ppa_signed_date,
      contract_value: job.contract_value,
      client_liaison: job.client_liaison
    });
  };

  const handleSaveJob = async () => {
    try {
      await api.put(`/presite-jobs/${jobId}`, editedJobData);
      toast.success('Job details updated successfully');
      setEditingJob(false);
      setShowOtherRep(false);
      loadJob();
    } catch (error) {
      toast.error('Failed to update job');
    }
  };

  const handleCancelEdit = () => {
    setEditingJob(false);
    setShowOtherRep(false);
    setEditedJobData({});
  };

  const handleRepChange = (value) => {
    if (value === 'Other') {
      setShowOtherRep(true);
      setEditedJobData(prev => ({ ...prev, rep: '' }));
    } else {
      setShowOtherRep(false);
      setEditedJobData(prev => ({ ...prev, rep: value }));
    }
  };

  const getTaskIcon = (status) => {
    if (status === 'completed') {
      return <CheckCircle2 className="w-5 h-5 text-green-600" />;
    } else if (status === 'in_progress') {
      return <Clock className="w-5 h-5 text-blue-600" />;
    }
    return <Circle className="w-5 h-5 text-slate-400" />;
  };

  const getTasksByCategory = () => {
    if (!job || !job.tasks) return {};
    
    const categories = {
      planning: [],
      contract: [],
      prestart_variations: [],
      final_plans: []
    };
    
    job.tasks.forEach(task => {
      if (categories[task.category]) {
        categories[task.category].push(task);
      }
    });
    
    return categories;
  };

  const getCategoryTitle = (category) => {
    const titles = {
      planning: 'Planning Phase',
      contract: 'Contract Phase',
      prestart_variations: 'Prestart Variations',
      final_plans: 'Final Plans'
    };
    return titles[category] || category;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-xl text-slate-600">Loading...</div>
      </div>
    );
  }

  if (!job) {
    return null;
  }

  const tasksByCategory = getTasksByCategory();

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile Menu Button */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-slate-900 text-white rounded-lg"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Sidebar */}
      <div className={`sidebar ${sidebarOpen ? 'w-64' : ''} lg:block ${!sidebarOpen && 'hidden lg:block'}`}>
        <div className="p-6 border-b border-slate-700">
          <h1 className="text-2xl font-bold text-white">ClickHome</h1>
          <p className="text-slate-400 text-sm mt-1">Construction Management</p>
        </div>
        <nav className="p-4">
          <a href="/" className="sidebar-item">
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
          </a>
          <a href="/projects" className="sidebar-item">
            <FolderKanban className="w-5 h-5" />
            Projects
          </a>
          <a href="/workflow-admin" className="sidebar-item">
            <HardHat className="w-5 h-5" />
            Workflow Admin
          </a>
          <a href="/crm" className="sidebar-item">
            <TrendingUp className="w-5 h-5" />
            CRM & Leads
          </a>
          <a href="/new-deal-setup" className="sidebar-item">
            <Briefcase className="w-5 h-5" />
            New Deal Set Up
          </a>
          <a href="/presite" className="sidebar-item active">
            <FileText className="w-5 h-5" />
            Presite
          </a>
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
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        <div className="mb-6">
          <Button variant="outline" onClick={() => navigate('/presite')} className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Presite Jobs
          </Button>
          
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-4xl font-bold text-slate-900 mb-2">{job.job_no}</h1>
              <p className="text-slate-600">{job.client_name}</p>
            </div>
            <Badge className={job.status === 'presite' ? 'bg-green-500' : 'bg-blue-500'}>
              {job.status === 'presite' ? 'Presite' : 'New Deal Setup'}
            </Badge>
          </div>
        </div>

        {/* Job Details Card */}
        <Card className="mb-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Job Details</CardTitle>
            {!editingJob ? (
              <Button variant="outline" size="sm" onClick={handleEditJob}>
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleCancelEdit}>
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
                <Button size="sm" onClick={handleSaveJob}>
                  <Save className="w-4 h-4 mr-2" />
                  Save
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent>
            {!editingJob ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <Label className="text-slate-600">Job No.</Label>
                  <p className="font-medium mt-1">{job.job_no}</p>
                </div>
                <div>
                  <Label className="text-slate-600">Client Name</Label>
                  <p className="font-medium mt-1">{job.client_name}</p>
                </div>
                <div>
                  <Label className="text-slate-600">Site Address</Label>
                  <p className="font-medium mt-1">{job.site_address}</p>
                </div>
                <div>
                  <Label className="text-slate-600">Sales Rep</Label>
                  <p className="font-medium mt-1">{job.rep}</p>
                </div>
                <div>
                  <Label className="text-slate-600">Client Liaison</Label>
                  <p className="font-medium mt-1">{job.client_liaison || 'Not assigned'}</p>
                </div>
                <div>
                  <Label className="text-slate-600">Contract Value</Label>
                  <p className="font-medium mt-1">
                    {job.contract_value ? `$${job.contract_value.toLocaleString()}` : 'N/A'}
                  </p>
                </div>
                <div>
                  <Label className="text-slate-600">PPA Signed Date</Label>
                  <p className="font-medium mt-1">
                    {job.ppa_signed_date ? new Date(job.ppa_signed_date).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label>Job No.</Label>
                  <Input
                    value={editedJobData.job_no}
                    onChange={(e) => setEditedJobData({ ...editedJobData, job_no: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Client Name</Label>
                  <Input
                    value={editedJobData.client_name}
                    onChange={(e) => setEditedJobData({ ...editedJobData, client_name: e.target.value })}
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>Site Address</Label>
                  <Input
                    value={editedJobData.site_address}
                    onChange={(e) => setEditedJobData({ ...editedJobData, site_address: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Sales Rep</Label>
                  <Select 
                    onValueChange={handleRepChange}
                    value={editedJobData.rep && !showOtherRep ? editedJobData.rep : undefined}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Sales Rep" />
                    </SelectTrigger>
                    <SelectContent>
                      {salesReps.map((rep) => (
                        <SelectItem key={rep} value={rep}>
                          {rep}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {showOtherRep && (
                    <Input
                      value={editedJobData.rep || ''}
                      onChange={(e) => setEditedJobData({ ...editedJobData, rep: e.target.value })}
                      placeholder="Enter sales rep name"
                      className="mt-2"
                    />
                  )}
                </div>
                <div>
                  <Label>Client Liaison</Label>
                  <Input
                    value={editedJobData.client_liaison || ''}
                    onChange={(e) => setEditedJobData({ ...editedJobData, client_liaison: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Contract Value</Label>
                  <Input
                    type="number"
                    value={editedJobData.contract_value || ''}
                    onChange={(e) => setEditedJobData({ ...editedJobData, contract_value: parseFloat(e.target.value) })}
                  />
                </div>
                <div>
                  <Label>PPA Signed Date</Label>
                  <Input
                    type="date"
                    value={editedJobData.ppa_signed_date || ''}
                    onChange={(e) => setEditedJobData({ ...editedJobData, ppa_signed_date: e.target.value })}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Task Categories */}
        <div className="space-y-6">
          {Object.entries(tasksByCategory).map(([category, tasks]) => (
            tasks.length > 0 && (
              <Card key={category}>
                <CardHeader>
                  <CardTitle>{getCategoryTitle(category)}</CardTitle>
                  <CardDescription>
                    {tasks.filter(t => t.status === 'completed').length} of {tasks.length} tasks completed
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {tasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex items-start justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-start gap-3 flex-1">
                          <div className="mt-1">
                            {getTaskIcon(task.status)}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium text-slate-900">{task.name}</div>
                            {task.completed_date && (
                              <div className="text-sm text-slate-500 mt-1">
                                Completed: {new Date(task.completed_date).toLocaleDateString()}
                              </div>
                            )}
                            
                            {/* Date picker for in-progress or editing completed tasks */}
                            {(task.status === 'in_progress' || editingTaskId === task.id) && (
                              <div className="mt-2 flex items-center gap-2">
                                <Label className="text-xs text-slate-600">Completion Date:</Label>
                                <Input
                                  type="date"
                                  value={taskDates[task.id] || new Date().toISOString().split('T')[0]}
                                  onChange={(e) => handleTaskDateChange(task.id, e.target.value)}
                                  className="w-40 h-8 text-sm"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {task.status === 'pending' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleTaskStatusChange(task.id, 'in_progress')}
                            >
                              Start
                            </Button>
                          )}
                          {task.status === 'in_progress' && (
                            <Button
                              size="sm"
                              onClick={() => handleTaskStatusChange(task.id, 'completed')}
                            >
                              Complete
                            </Button>
                          )}
                          {task.status === 'completed' && (
                            <>
                              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                Completed
                              </Badge>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setEditingTaskId(task.id);
                                  handleTaskDateChange(task.id, task.completed_date);
                                }}
                                className="text-xs"
                              >
                                Edit Date
                              </Button>
                            </>
                          )}
                          {editingTaskId === task.id && task.status === 'completed' && (
                            <Button
                              size="sm"
                              onClick={() => handleTaskStatusChange(task.id, 'completed')}
                            >
                              Save
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )
          ))}
        </div>
      </div>
    </div>
  );
}
