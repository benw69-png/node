import { useState, useEffect } from 'react';
import { api } from '@/App';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { LayoutDashboard, FolderKanban, TrendingUp, LogOut, Plus, Menu, X, HardHat, Trash2, Briefcase, FileText } from 'lucide-react';
import DeleteBin from '@/components/DeleteBin';

export default function ProjectManagement({ user, onLogout }) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [showDialog, setShowDialog] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newProject, setNewProject] = useState({
    name: '',
    client_id: '',
    client_name: '',
    address: '',
    status: 'planning',
    start_date: '',
    end_date: '',
    budget: 0,
    supervisor_id: '',
    supervisor_name: '',
    description: ''
  });

  useEffect(() => {
    loadProjects();
    loadUsers();
  }, []);

  const loadProjects = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data);
    } catch (error) {
      toast.error('Failed to load projects');
    }
  };

  const loadUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch (error) {
      console.error('Failed to load users');
    }
  };

  const handleDeleteProject = async (projectId, projectName) => {
    if (!window.confirm(`Are you sure you want to delete the project "${projectName}"? This will permanently delete all associated data including tasks, milestones, documents, and cannot be undone.`)) {
      return;
    }

    try {
      await api.delete(`/projects/${projectId}`);
      toast.success('Project deleted successfully');
      loadProjects();
    } catch (error) {
      if (error.response?.status === 403) {
        toast.error('Only admins can delete projects');
      } else {
        toast.error('Failed to delete project');
      }
    }
  };

  const handleBinDelete = async (itemId, deleteType) => {
    if (deleteType === 'project') {
      try {
        await api.delete(`/projects/${itemId}`);
        toast.success('Project deleted successfully');
        loadProjects();
      } catch (error) {
        if (error.response?.status === 403) {
          toast.error('Only admins can delete projects');
        } else {
          toast.error('Failed to delete project');
        }
      }
    }
  };

  const handleDragStart = (e, project) => {
    e.dataTransfer.setData('itemId', project.id);
    e.dataTransfer.setData('itemName', project.name);
    e.dataTransfer.setData('deleteType', 'project');
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      await api.post('/projects', newProject);
      toast.success('Project created successfully');
      setShowDialog(false);
      setNewProject({
        name: '',
        client_id: '',
        client_name: '',
        address: '',
        status: 'planning',
        start_date: '',
        end_date: '',
        budget: 0,
        supervisor_id: '',
        supervisor_name: '',
        description: ''
      });
      loadProjects();
    } catch (error) {
      toast.error('Failed to create project');
    }
  };

  const customers = users.filter(u => u.role === 'customer');
  const supervisors = users.filter(u => u.role === 'supervisor');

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
          <p className="text-slate-400 text-sm mt-1">Construction Management</p>
        </div>
        <nav className="p-4">
          <a href="/" className="sidebar-item" data-testid="nav-dashboard">
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
          </a>
          <a href="/projects" className="sidebar-item active" data-testid="nav-projects">
            <FolderKanban className="w-5 h-5" />
            Onsite Projects
          </a>
          <a href="/workflow-admin" className="sidebar-item" data-testid="nav-workflow">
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
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="projects-title">Project Management</h1>
            <p className="text-slate-600">Manage all your construction projects</p>
          </div>
          <Dialog open={showDialog} onOpenChange={setShowDialog}>
            <DialogTrigger asChild>
              <Button className="bg-blue-900 hover:bg-blue-800" data-testid="create-project-button">
                <Plus className="w-5 h-5 mr-2" />
                New Project
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create New Project</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateProject} className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Project Name</Label>
                    <Input
                      data-testid="project-name-input"
                      value={newProject.name}
                      onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label>Address</Label>
                    <Input
                      data-testid="project-address-input"
                      value={newProject.address}
                      onChange={(e) => setNewProject({ ...newProject, address: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Client</Label>
                    <select
                      data-testid="project-client-select"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md"
                      value={newProject.client_id}
                      onChange={(e) => {
                        const client = customers.find(c => c.id === e.target.value);
                        setNewProject({
                          ...newProject,
                          client_id: e.target.value,
                          client_name: client ? client.name : ''
                        });
                      }}
                      required
                    >
                      <option value="">Select client</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>{c.name} - {c.email}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>Supervisor</Label>
                    <select
                      data-testid="project-supervisor-select"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md"
                      value={newProject.supervisor_id}
                      onChange={(e) => {
                        const supervisor = supervisors.find(s => s.id === e.target.value);
                        setNewProject({
                          ...newProject,
                          supervisor_id: e.target.value,
                          supervisor_name: supervisor ? supervisor.name : ''
                        });
                      }}
                    >
                      <option value="">Select supervisor</option>
                      {supervisors.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Start Date</Label>
                    <Input
                      type="date"
                      data-testid="project-start-date-input"
                      value={newProject.start_date}
                      onChange={(e) => setNewProject({ ...newProject, start_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>End Date</Label>
                    <Input
                      type="date"
                      data-testid="project-end-date-input"
                      value={newProject.end_date}
                      onChange={(e) => setNewProject({ ...newProject, end_date: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Budget ($)</Label>
                    <Input
                      type="number"
                      data-testid="project-budget-input"
                      value={newProject.budget}
                      onChange={(e) => setNewProject({ ...newProject, budget: parseFloat(e.target.value) })}
                      required
                    />
                  </div>
                  <div>
                    <Label>Status</Label>
                    <select
                      data-testid="project-status-select"
                      className="w-full px-3 py-2 border border-slate-300 rounded-md"
                      value={newProject.status}
                      onChange={(e) => setNewProject({ ...newProject, status: e.target.value })}
                    >
                      <option value="planning">Planning</option>
                      <option value="presite">Presite</option>
                      <option value="in_progress">In Progress</option>
                      <option value="on_hold">On Hold</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>
                <div>
                  <Label>Description</Label>
                  <textarea
                    data-testid="project-description-input"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                    rows="3"
                    value={newProject.description}
                    onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                  />
                </div>
                <Button type="submit" className="w-full bg-blue-900 hover:bg-blue-800" data-testid="submit-project-button">
                  Create Project
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="projects-grid">
          {projects.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <p className="text-slate-500 mb-4">No projects yet. Create your first project to get started.</p>
            </div>
          ) : (
            projects.map((project) => (
              <div
                key={project.id}
                draggable={user.role === 'admin'}
                onDragStart={(e) => handleDragStart(e, project)}
                className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 card-hover cursor-move"
                data-testid={`project-card-${project.id}`}
              >
                <div className="flex items-start justify-between mb-4">
                  <h3 
                    className="font-bold text-lg text-slate-900 cursor-pointer hover:text-blue-600"
                    onClick={() => navigate(`/projects/${project.id}`)}
                  >
                    {project.name}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className={`status-badge status-${project.status}`}>
                      {project.status.replace('_', ' ')}
                    </span>
                    {user.role === 'admin' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteProject(project.id, project.name);
                        }}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                        title="Delete project"
                        data-testid={`delete-project-${project.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                <div 
                  className="space-y-2 mb-4 cursor-pointer"
                  onClick={() => navigate(`/projects/${project.id}`)}
                >
                  {project.description && project.description.includes('PreSite Job') && (
                    <div className="mb-2">
                      <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-purple-100 text-purple-700">
                        📋 From Presite
                      </span>
                    </div>
                  )}
                  <p className="text-sm text-slate-600">
                    <span className="font-medium">Client:</span> {project.client_name}
                  </p>
                  <p className="text-sm text-slate-600">
                    <span className="font-medium">Address:</span> {project.address}
                  </p>
                  {project.supervisor_name && (
                    <p className="text-sm text-slate-600">
                      <span className="font-medium">Supervisor:</span> {project.supervisor_name}
                    </p>
                  )}
                  <p className="text-sm font-semibold text-blue-600">
                    Budget: ${project.budget.toLocaleString()}
                  </p>
                </div>
                <div onClick={() => navigate(`/projects/${project.id}`)} className="cursor-pointer">
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                    <span>Progress</span>
                    <span>{project.completion_percentage}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${project.completion_percentage}%` }}></div>
                  </div>
                </div>
                {(project.start_date || project.end_date) && (
                  <div 
                    className="mt-4 pt-4 border-t border-slate-200 text-xs text-slate-600 cursor-pointer"
                    onClick={() => navigate(`/projects/${project.id}`)}
                  >
                    {project.start_date && <div>Start: {project.start_date}</div>}
                    {project.end_date && <div>End: {project.end_date}</div>}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Delete Bin */}
      {user.role === 'admin' && <DeleteBin onDelete={handleBinDelete} />}
    </div>
  );
}