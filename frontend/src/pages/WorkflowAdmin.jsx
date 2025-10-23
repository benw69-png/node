import { useState, useEffect } from 'react';
import { api } from '@/App';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LayoutDashboard, FolderKanban, TrendingUp, LogOut, Menu, X, Search, ChevronRight, CheckCircle2, Clock, User, HardHat, Briefcase, FileText } from 'lucide-react';

export default function WorkflowAdmin({ user, onLogout }) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [allTasks, setAllTasks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data);
    } catch (error) {
      toast.error('Failed to load projects');
    }
  };

  const loadProjectTasks = async (projectId) => {
    try {
      const res = await api.get(`/tasks/project/${projectId}`);
      setAllTasks(res.data);
    } catch (error) {
      toast.error('Failed to load tasks');
    }
  };

  const handleProjectSelect = async (project) => {
    setSelectedProject(project);
    await loadProjectTasks(project.id);
  };

  const getTaskPhase = (sequence) => {
    if (sequence <= 3) return 'Lead Generation';
    if (sequence <= 10) return 'Design';
    if (sequence <= 16) return 'Estimating & Proposal';
    if (sequence <= 22) return 'Pre-Contract Setup';
    if (sequence <= 30) return 'Planning & Drawings';
    if (sequence <= 33) return 'Certifications';
    if (sequence <= 38) return 'Amendments';
    if (sequence <= 45) return 'Contract Preparation';
    return 'Client Handover';
  };

  const groupTasksByPhase = () => {
    const phases = {};
    allTasks.forEach(task => {
      const phase = getTaskPhase(task.sequence);
      if (!phases[phase]) {
        phases[phase] = [];
      }
      phases[phase].push(task);
    });
    return phases;
  };

  const getPhaseProgress = (phaseTasks) => {
    if (phaseTasks.length === 0) return 0;
    const completed = phaseTasks.filter(t => t.status === 'completed').length;
    return Math.round((completed / phaseTasks.length) * 100);
  };

  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.client_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupedTasks = selectedProject ? groupTasksByPhase() : {};
  const completedTasks = allTasks.filter(t => t.status === 'completed').length;
  const overallProgress = allTasks.length > 0 ? Math.round((completedTasks / allTasks.length) * 100) : 0;

  const handleChecklistToggle = async (taskId, index, currentChecklist) => {
    const newChecklist = [...currentChecklist];
    newChecklist[index] = !newChecklist[index];
    
    try {
      await api.put(`/tasks/${taskId}/checklist`, newChecklist);
      await loadProjectTasks(selectedProject.id);
      if (selectedTask && selectedTask.id === taskId) {
        setSelectedTask({ ...selectedTask, checklist_completed: newChecklist });
      }
      toast.success('Checklist updated');
    } catch (error) {
      toast.error('Failed to update checklist');
    }
  };

  const handleCompleteTask = async (taskId) => {
    const task = allTasks.find(t => t.id === taskId) || selectedTask;
    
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
      await loadProjectTasks(selectedProject.id);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to complete task');
    }
    setLoading(false);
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
          <p className="text-slate-400 text-sm mt-1">Workflow Admin</p>
        </div>
        <nav className="p-4">
          <a href="/" className="sidebar-item" data-testid="nav-dashboard">
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
          </a>
          <a href="/projects" className="sidebar-item" data-testid="nav-projects">
            <FolderKanban className="w-5 h-5" />
            Onsite Projects
          </a>
          <a href="/workflow-admin" className="sidebar-item active" data-testid="nav-workflow">
            <HardHat className="w-5 h-5" />
            Workflow Admin
          </a>
          <a href="/crm" className="sidebar-item" data-testid="nav-crm">
            <TrendingUp className="w-5 h-5" />
            CRM & Leads
          </a>
          <a href="/new-deal-setup" className="sidebar-item" data-testid="nav-new-deal">
            <Briefcase className="w-5 h-5" />
            New Deal Set Up
          </a>
          <a href="/presite" className="sidebar-item" data-testid="nav-presite">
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
            data-testid="logout-button"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="main-content">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="workflow-admin-title">
            Workflow Administration
          </h1>
          <p className="text-slate-600">View and monitor all project workflows and task assignments</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Project List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-xl font-bold text-slate-900 mb-4">Projects</h2>
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    placeholder="Search projects..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    data-testid="search-projects-input"
                  />
                </div>
              </div>
              <div className="space-y-2 max-h-[600px] overflow-y-auto" data-testid="projects-list">
                {filteredProjects.length === 0 ? (
                  <p className="text-slate-500 text-center py-4">No projects found</p>
                ) : (
                  filteredProjects.map((project) => (
                    <div
                      key={project.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-all ${
                        selectedProject?.id === project.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-slate-200 hover:border-blue-300'
                      }`}
                      onClick={() => handleProjectSelect(project)}
                      data-testid={`project-item-${project.id}`}
                    >
                      <h3 className="font-semibold text-slate-900 mb-1">{project.name}</h3>
                      <p className="text-sm text-slate-600">{project.client_name}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge className={`text-xs status-${project.status}`}>
                          {project.status.replace('_', ' ')}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Workflow Details */}
          <div className="lg:col-span-2">
            {!selectedProject ? (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
                <Clock className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Select a Project</h3>
                <p className="text-slate-600">Choose a project from the list to view its workflow</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Project Header */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 mb-2">{selectedProject.name}</h2>
                      <p className="text-slate-600">Client: {selectedProject.client_name}</p>
                    </div>
                    <Badge className={`status-${selectedProject.status}`}>
                      {selectedProject.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-sm text-slate-600 mb-2">
                      <span className="font-medium">Overall Workflow Progress</span>
                      <span className="font-bold text-lg text-blue-600">{overallProgress}%</span>
                    </div>
                    <Progress value={overallProgress} className="h-3" />
                    <p className="text-xs text-slate-500 mt-2">
                      {completedTasks} of {allTasks.length} tasks completed
                    </p>
                  </div>
                </div>

                {/* Tasks by Phase */}
                <div className="space-y-4" data-testid="workflow-phases">
                  {Object.keys(groupedTasks).length === 0 ? (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
                      <h3 className="text-lg font-bold text-slate-900 mb-4">Complete Workflow Template (46 Tasks)</h3>
                      <p className="text-slate-600 mb-4">This shows all tasks that will be assigned when you start the workflow.</p>
                      <Button
                        onClick={() => navigate(`/leads/${selectedProject.client_id}`)}
                        className="mb-6"
                      >
                        Start Workflow for This Project
                      </Button>
                      
                      {/* Show all template tasks */}
                      <div className="space-y-4">
                        {[
                          { phase: 'Lead Generation', start: 1, end: 3 },
                          { phase: 'Design', start: 4, end: 10 },
                          { phase: 'Estimating & Proposal', start: 11, end: 16 },
                          { phase: 'Pre-Contract Setup', start: 17, end: 22 },
                          { phase: 'Planning & Drawings', start: 23, end: 30 },
                          { phase: 'Certifications', start: 31, end: 33 },
                          { phase: 'Amendments', start: 34, end: 38 },
                          { phase: 'Contract Preparation', start: 39, end: 45 },
                          { phase: 'Client Handover', start: 46, end: 46 }
                        ].map(({ phase, start, end }) => {
                          const TASK_TEMPLATES = [
                            {seq: 1, name: "New Lead - Information Entry", dept: "Sales", assignee: "Sales Consultant"},
                            {seq: 2, name: "New Lead - Followup Call", dept: "Sales", assignee: "Sales Consultant"},
                            {seq: 3, name: "New Lead - Initial Client Meeting", dept: "Sales", assignee: "Sales Consultant"},
                            {seq: 4, name: "Initial Contact Made - Approve for Design", dept: "Administration", assignee: "Ben White"},
                            {seq: 5, name: "Initial Contact Made - Submit for Design", dept: "Sales", assignee: "Sales Consultant"},
                            {seq: 6, name: "Plan Design - Generate Design", dept: "Drafting", assignee: "Gary Henderson"},
                            {seq: 7, name: "Plan Design Presented - Send Sketch to Client", dept: "Sales", assignee: "Sales Consultant"},
                            {seq: 8, name: "Plan Design Presented - Log Sketch Amendments", dept: "Sales", assignee: "Sales Consultant"},
                            {seq: 9, name: "Plan Design Presented - Update Sketch", dept: "Drafting", assignee: "Gary Henderson"},
                            {seq: 10, name: "Plan Design Presented - Prepare for Estimating", dept: "Sales", assignee: "Sales Consultant"},
                            {seq: 11, name: "In Estimating - Generate Estimate", dept: "Estimating", assignee: "Chris Pontin"},
                            {seq: 12, name: "In Estimating - Price Check/Confirmation", dept: "Estimating", assignee: "Chris Pontin"},
                            {seq: 13, name: "In Estimating - Generate Proposal", dept: "Estimating", assignee: "Chris Pontin"},
                            {seq: 14, name: "Estimate Presented - Send Proposal to Client", dept: "Sales", assignee: "Sales Consultant"},
                            {seq: 15, name: "Estimate Presented - Followup Call/Meeting", dept: "Sales", assignee: "Sales Consultant"},
                            {seq: 16, name: "Estimate Presented - PPA Signing Meeting/Call", dept: "Sales", assignee: "Sales Consultant"},
                            {seq: 17, name: "PPA Signed - PPA Deposit Received", dept: "Accounts", assignee: "Maureen van Aarde"},
                            {seq: 18, name: "PPA Signed - Job specification & plan check", dept: "Contracts", assignee: "Mark van Aarde"},
                            {seq: 19, name: "PPA Signed - Request DB4UD", dept: "Drafting", assignee: "Carl Anderson"},
                            {seq: 20, name: "PPA Signed - Site Survey", dept: "Drafting", assignee: "Carl Anderson"},
                            {seq: 21, name: "PPA Signed - Site Classification", dept: "Drafting", assignee: "Carl Anderson"},
                            {seq: 22, name: "PPA Signed - DA/Planning Check", dept: "Drafting", assignee: "Carl Anderson"},
                            {seq: 23, name: "In Planning - Assign Draftee", dept: "Drafting", assignee: "Carl Anderson"},
                            {seq: 24, name: "In Planning - Prepare Planning Drawings", dept: "Drafting", assignee: "Draftee"},
                            {seq: 25, name: "In Planning - Planning Drawings Checking", dept: "Drafting", assignee: "Carl Anderson"},
                            {seq: 26, name: "Working Drawings - Assign Draftee", dept: "Drafting", assignee: "Carl Anderson"},
                            {seq: 27, name: "Working Drawings - Prepare Drawings", dept: "Drafting", assignee: "Draftee"},
                            {seq: 28, name: "Working Drawings - Checking", dept: "Drafting", assignee: "Carl Anderson"},
                            {seq: 29, name: "In Planning - Planning/DA Approval Lodgement", dept: "Drafting", assignee: "Carl Anderson"},
                            {seq: 30, name: "In Planning - Planning/DA Checked", dept: "Drafting", assignee: "Carl Anderson"},
                            {seq: 31, name: "Drafting - Check/Order BAL Certification", dept: "Drafting", assignee: "Carl Anderson"},
                            {seq: 32, name: "Drafting - Check/Order Noise Report", dept: "Drafting", assignee: "Carl Anderson"},
                            {seq: 33, name: "Drafting - Order Energy Report", dept: "Drafting", assignee: "Carl Anderson"},
                            {seq: 34, name: "Working Drawings - Demolition Notice", dept: "Sales", assignee: "Sales Consultant"},
                            {seq: 35, name: "Pre Contract - Raise Amendments", dept: "Sales", assignee: "Sales Consultant"},
                            {seq: 36, name: "Pre Contract - Submit Amendments for Signing", dept: "Sales", assignee: "Sales Consultant"},
                            {seq: 37, name: "Pre Contract - Submit Amendments to Drafting", dept: "Sales", assignee: "Sales Consultant"},
                            {seq: 38, name: "Pre Contract - Update Working Drawings", dept: "Drafting", assignee: "Carl Anderson"},
                            {seq: 39, name: "Contracts In Progress - Request Siteworks Quotes", dept: "Contracts", assignee: "Mark van Aarde"},
                            {seq: 40, name: "Contracts In Progress - Prepare Addenda", dept: "Contracts", assignee: "Mark van Aarde"},
                            {seq: 41, name: "Contracts In Progress - Energy Upgrades", dept: "Contracts", assignee: "Mark van Aarde"},
                            {seq: 42, name: "Contracts In Progress - BAL Upgrades", dept: "Contracts", assignee: "Mark van Aarde"},
                            {seq: 43, name: "Contracts In Progress - Noise Upgrades", dept: "Contracts", assignee: "Mark van Aarde"},
                            {seq: 44, name: "Contracts In Progress - Final Check", dept: "Contracts", assignee: "Mark van Aarde"},
                            {seq: 45, name: "Contracts In Progress - Contracts Issued", dept: "Contracts", assignee: "Mark van Aarde"},
                            {seq: 46, name: "Contracts In Progress - Prepare Client for Prestart", dept: "Sales", assignee: "Sales Consultant"}
                          ];
                          
                          const phaseTasks = TASK_TEMPLATES.filter(t => t.seq >= start && t.seq <= end);
                          
                          return (
                            <div key={phase} className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                              <h4 className="font-bold text-slate-900 mb-3">{phase}</h4>
                              <div className="space-y-2">
                                {phaseTasks.map(task => (
                                  <div key={task.seq} className="bg-white rounded p-3 border border-slate-200 text-sm">
                                    <div className="flex items-start justify-between">
                                      <div className="flex-1">
                                        <div className="font-semibold text-slate-900">{task.name}</div>
                                        <div className="flex items-center gap-2 mt-1">
                                          <Badge variant="outline" className="text-xs">Step {task.seq}</Badge>
                                          <span className="text-xs text-slate-500">{task.dept}</span>
                                        </div>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 mt-2 text-xs text-slate-600">
                                      <User className="w-3 h-3" />
                                      <span><strong>Will assign to:</strong> {task.assignee}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    Object.entries(groupedTasks).map(([phase, tasks]) => {
                      const phaseProgress = getPhaseProgress(tasks);
                      const isCompleted = phaseProgress === 100;
                      const inProgress = tasks.some(t => t.status === 'pending') && tasks.some(t => t.status === 'completed');
                      
                      return (
                        <div key={phase} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-3">
                              {isCompleted ? (
                                <CheckCircle2 className="w-6 h-6 text-green-600" />
                              ) : inProgress ? (
                                <Clock className="w-6 h-6 text-blue-600" />
                              ) : (
                                <Clock className="w-6 h-6 text-slate-400" />
                              )}
                              <h3 className="text-lg font-bold text-slate-900">{phase}</h3>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-sm text-slate-600">{phaseProgress}%</span>
                              <Progress value={phaseProgress} className="w-24 h-2" />
                            </div>
                          </div>
                          <div className="space-y-2">
                            {tasks.map((task) => (
                              <div
                                key={task.id}
                                className="border border-slate-200 rounded-lg p-4 hover:border-blue-300 transition-all cursor-pointer"
                                onClick={() => {
                                  setSelectedTask(task);
                                  setShowTaskDialog(true);
                                }}
                                data-testid={`task-${task.id}`}
                              >
                                <div className="flex items-start gap-3">
                                  <div className="mt-1">
                                    {task.status === 'completed' ? (
                                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                                    ) : (
                                      <Clock className="w-5 h-5 text-blue-600" />
                                    )}
                                  </div>
                                  <div className="flex-1">
                                    <div className="flex items-start justify-between mb-2">
                                      <div>
                                        <h4 className="font-semibold text-slate-900">{task.name}</h4>
                                        <div className="flex items-center gap-2 mt-1">
                                          <Badge variant="outline" className="text-xs">
                                            Step {task.sequence}
                                          </Badge>
                                          <span className="text-xs text-slate-500">{task.department}</span>
                                        </div>
                                      </div>
                                      <Badge className={`text-xs ${
                                        task.status === 'completed' ? 'bg-green-100 text-green-800' :
                                        task.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                                        'bg-slate-100 text-slate-800'
                                      }`}>
                                        {task.status.replace('_', ' ')}
                                      </Badge>
                                    </div>
                                    
                                    <div className="flex items-center gap-2 mt-2">
                                      <User className="w-4 h-4 text-slate-400" />
                                      <span className="text-sm text-slate-700">
                                        <strong>Assigned to:</strong> {task.assignee_name || 'Unassigned'}
                                      </span>
                                    </div>
                                    
                                    {task.due_date && (
                                      <p className="text-xs text-slate-600 mt-1">
                                        Due: {new Date(task.due_date).toLocaleDateString()}
                                      </p>
                                    )}
                                    
                                    {task.checklist_items && task.checklist_items.length > 0 && (
                                      <div className="mt-3 bg-slate-50 rounded p-2">
                                        <p className="text-xs text-slate-600 mb-2">
                                          Checklist: {task.checklist_completed.filter(Boolean).length}/{task.checklist_items.length} completed
                                        </p>
                                        <div className="space-y-1">
                                          {task.checklist_items.map((item, idx) => (
                                            <div key={idx} className="flex items-center gap-2">
                                              <div className={`w-3 h-3 rounded border ${
                                                task.checklist_completed[idx] 
                                                  ? 'bg-green-500 border-green-500' 
                                                  : 'border-slate-300'
                                              }`} />
                                              <span className="text-xs text-slate-600">{item}</span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Task Detail Dialog for Admin */}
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
                    <Badge className={selectedTask.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}>
                      {selectedTask.category}
                    </Badge>
                  </div>
                  <div>
                    <div className="text-sm text-slate-600 mb-1">Department</div>
                    <div className="font-semibold">{selectedTask.department}</div>
                  </div>
                  <div>
                    <div className="text-sm text-slate-600 mb-1">Assigned To</div>
                    <div className="font-semibold">{selectedTask.assignee_name || 'Unassigned'}</div>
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
                  <div>
                    <div className="text-sm text-slate-600 mb-1">Status</div>
                    <Badge className={selectedTask.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-800'}>
                      {selectedTask.status.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>

                {selectedTask.checklist_items && selectedTask.checklist_items.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-slate-900 mb-3">Checklist Items (Admin Override)</h3>
                    <div className="space-y-3" data-testid="admin-task-checklist">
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
                            data-testid={`admin-checklist-item-${index}`}
                            disabled={selectedTask.status === 'completed'}
                          />
                          <label className="flex-1 text-sm text-slate-700">
                            {item}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedTask.status !== 'completed' && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <p className="text-sm text-yellow-900">
                      <strong>Admin Override:</strong> You can complete this task on behalf of {selectedTask.assignee_name || 'the assignee'}.
                    </p>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  {selectedTask.status !== 'completed' && (
                    <Button
                      onClick={() => handleCompleteTask(selectedTask.id)}
                      className="flex-1 bg-green-600 hover:bg-green-700"
                      disabled={loading}
                      data-testid="admin-complete-task-button"
                    >
                      {loading ? 'Completing...' : 'Mark as Complete (Admin)'}
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={() => setShowTaskDialog(false)}
                    data-testid="cancel-button"
                  >
                    Close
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