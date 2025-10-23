import { useState, useEffect } from 'react';
import { api } from '@/App';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { LayoutDashboard, FolderKanban, TrendingUp, LogOut, Menu, X, HardHat, Briefcase, FileText, ArrowLeft, CheckCircle2, Circle, Clock, Calendar as CalendarIcon, Edit, Save, Plus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function PresiteJobDetails({ user, onLogout }) {
  const navigate = useNavigate();
  const { jobId } = useParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editingJob, setEditingJob] = useState(false);
  const [editedJobData, setEditedJobData] = useState({});
  const [showOtherRep, setShowOtherRep] = useState(false);
  const [newNote, setNewNote] = useState('');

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
    } catch (error) {
      toast.error('Failed to load job details');
      navigate('/presite');
    } finally {
      setLoading(false);
    }
  };

  const handleEditJob = () => {
    setEditingJob(true);
    setEditedJobData({
      job_no: job.job_no,
      client_name: job.client_name,
      client_email: job.client_email,
      client_phone: job.client_phone,
      site_address: job.site_address,
      rep: job.rep,
      ppa_signed_date: job.ppa_signed_date,
      contract_value: job.contract_value,
      siteworks: job.siteworks,
      optional_extras: job.optional_extras,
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

  const handleAddNote = async () => {
    if (!newNote.trim()) {
      toast.error('Please enter a note');
      return;
    }

    try {
      await api.post(`/presite-jobs/${jobId}/notes`, { text: newNote });
      toast.success('Note added successfully');
      setNewNote('');
      loadJob();
    } catch (error) {
      toast.error('Failed to add note');
    }
  };

  const handleChecklistToggle = async (taskId, checklistItemId) => {
    const task = job.tasks.find(t => t.id === taskId);
    if (!task) return;

    const updatedChecklist = task.checklist.map(item =>
      item.id === checklistItemId ? { ...item, completed: !item.completed } : item
    );

    try {
      await api.put(`/presite-jobs/${jobId}/tasks/${taskId}`, {
        checklist: updatedChecklist
      });
      loadJob();
    } catch (error) {
      toast.error('Failed to update checklist');
    }
  };

  const handleTaskComplete = async (taskId) => {
    const task = job.tasks.find(t => t.id === taskId);
    if (!task) return;

    // Check if all checklist items are completed
    const allChecklistComplete = task.checklist.every(item => item.completed);
    
    if (!allChecklistComplete && task.checklist.length > 0) {
      toast.error('Please complete all checklist items before marking task as complete');
      return;
    }

    try {
      const response = await api.put(`/presite-jobs/${jobId}/tasks/${taskId}`, {
        status: 'completed'
      });
      
      // Check if all tasks are now completed
      if (response.data.all_tasks_completed) {
        toast.success('🎉 All presite tasks completed! Job has been moved to Onsite Projects.', {
          duration: 6000
        });
        // Navigate to onsite projects after a delay
        setTimeout(() => {
          navigate('/projects');
        }, 3000);
      } else {
        toast.success('Task completed! Next task has been started.');
      }
      
      loadJob();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to complete task');
    }
  };

  const handleTaskStart = async (taskId) => {
    try {
      await api.put(`/presite-jobs/${jobId}/tasks/${taskId}`, {
        status: 'in_progress'
      });
      toast.success('Task started');
      loadJob();
    } catch (error) {
      toast.error('Failed to start task');
    }
  };

  const getTaskStatusIcon = (status) => {
    if (status === 'completed') return <CheckCircle2 className="w-5 h-5 text-green-600" />;
    if (status === 'in_progress') return <Clock className="w-5 h-5 text-blue-600" />;
    return <Circle className="w-5 h-5 text-slate-400" />;
  };

  const getTaskStatusBadge = (status) => {
    if (status === 'completed') return <Badge className="bg-green-600">Completed</Badge>;
    if (status === 'in_progress') return <Badge className="bg-blue-600">In Progress</Badge>;
    return <Badge variant="outline">Pending</Badge>;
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
            Onsite Projects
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
                  <Label className="text-slate-600">Client Name</Label>
                  <p className="font-medium mt-1">{job.client_name}</p>
                </div>
                <div>
                  <Label className="text-slate-600">Client Email</Label>
                  <p className="font-medium mt-1">{job.client_email || 'N/A'}</p>
                </div>
                <div>
                  <Label className="text-slate-600">Client Phone</Label>
                  <p className="font-medium mt-1">{job.client_phone || 'N/A'}</p>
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
                  <Label className="text-slate-600">Siteworks</Label>
                  <p className="font-medium mt-1">
                    {job.siteworks ? `$${job.siteworks.toLocaleString()}` : 'N/A'}
                  </p>
                </div>
                <div>
                  <Label className="text-slate-600">Optional Extras</Label>
                  <p className="font-medium mt-1">
                    {job.optional_extras ? `$${job.optional_extras.toLocaleString()}` : 'N/A'}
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
                <div>
                  <Label>Client Email</Label>
                  <Input
                    type="email"
                    value={editedJobData.client_email || ''}
                    onChange={(e) => setEditedJobData({ ...editedJobData, client_email: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Client Phone</Label>
                  <Input
                    type="tel"
                    value={editedJobData.client_phone || ''}
                    onChange={(e) => setEditedJobData({ ...editedJobData, client_phone: e.target.value })}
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
                  <Label>Siteworks</Label>
                  <Input
                    type="number"
                    value={editedJobData.siteworks || ''}
                    onChange={(e) => setEditedJobData({ ...editedJobData, siteworks: parseFloat(e.target.value) })}
                  />
                </div>
                <div>
                  <Label>Optional Extras</Label>
                  <Input
                    type="number"
                    value={editedJobData.optional_extras || ''}
                    onChange={(e) => setEditedJobData({ ...editedJobData, optional_extras: parseFloat(e.target.value) })}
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

        {/* Pre Site Tasks Section */}
        <div className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Pre Site Tasks ({job.tasks ? job.tasks.filter(t => t.status === 'completed').length : 0}/{job.tasks ? job.tasks.length : 0})</CardTitle>
              <CardDescription>Complete all tasks in sequence. Each task must have all checklist items checked before completion.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {job.tasks && job.tasks.map((task, index) => (
                  <div
                    key={task.id}
                    className={`border rounded-lg p-4 transition-all ${
                      task.status === 'completed' ? 'bg-green-50 border-green-200' :
                      task.status === 'in_progress' ? 'bg-blue-50 border-blue-200' :
                      'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-start gap-3 flex-1">
                        {getTaskStatusIcon(task.status)}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-semibold text-slate-600">Task {task.sequence}</span>
                            <h3 className="font-semibold text-slate-900">{task.name}</h3>
                          </div>
                          <div className="flex flex-wrap gap-3 text-sm text-slate-600 mb-2">
                            <span>📋 {task.department}</span>
                            <span>👤 {task.assignee_name}</span>
                            {task.date_started && (
                              <span>🕐 Started: {new Date(task.date_started).toLocaleDateString()}</span>
                            )}
                            {task.date_completed && (
                              <span>✅ Completed: {new Date(task.date_completed).toLocaleDateString()}</span>
                            )}
                          </div>

                          {/* Checklist Items */}
                          {task.checklist && task.checklist.length > 0 && (
                            <div className="mt-3 space-y-2 pl-8">
                              {task.checklist.map((item) => (
                                <div key={item.id} className="flex items-start gap-2">
                                  <input
                                    type="checkbox"
                                    checked={item.completed}
                                    onChange={() => handleChecklistToggle(task.id, item.id)}
                                    disabled={task.status === 'completed' || task.status === 'pending'}
                                    className="mt-1 w-4 h-4 text-blue-600 rounded focus:ring-blue-500 disabled:opacity-50"
                                  />
                                  <label className={`text-sm ${item.completed ? 'line-through text-slate-500' : 'text-slate-700'}`}>
                                    {item.text}
                                  </label>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {getTaskStatusBadge(task.status)}
                        {task.status === 'pending' && index === 0 && (
                          <Button size="sm" onClick={() => handleTaskStart(task.id)}>
                            Start Task
                          </Button>
                        )}
                        {task.status === 'in_progress' && (
                          <Button
                            size="sm"
                            onClick={() => handleTaskComplete(task.id)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            Mark Complete
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Notes Section */}
        <div className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
              <CardDescription>Add notes and updates about this job. All notes are timestamped and attributed to the author.</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Add Note Form */}
              <div className="mb-6">
                <Label htmlFor="new_note">Add a Note</Label>
                <div className="flex gap-2 mt-2">
                  <Textarea
                    id="new_note"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Type your note here..."
                    rows={3}
                    className="flex-1"
                  />
                  <Button onClick={handleAddNote} className="self-end">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Note
                  </Button>
                </div>
              </div>

              {/* Display Notes */}
              <div className="space-y-4">
                {job.notes && job.notes.length > 0 ? (
                  [...job.notes].reverse().map((note) => (
                    <div key={note.id} className="border-l-4 border-blue-500 pl-4 py-2 bg-slate-50 rounded">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-slate-900">{note.author_name}</span>
                        <span className="text-sm text-slate-500">
                          {new Date(note.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-slate-700 whitespace-pre-wrap">{note.text}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-500 text-center py-8">No notes yet. Add the first note above.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
