import { useState, useEffect } from 'react';
import { api } from '@/App';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LayoutDashboard, FolderKanban, Users, TrendingUp, LogOut, Menu, X, HardHat, Briefcase, FileText, Plus, Building2, DollarSign, Calendar, Search, Edit, Eye, Mail, Phone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import DeleteBin from '@/components/DeleteBin';

export default function PresitePage({ user, onLogout }) {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJob, setSelectedJob] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const jobsPerPage = 25;

  useEffect(() => {
    loadJobs();
  }, []);

  useEffect(() => {
    // Auto-select first job when jobs load
    if (jobs.length > 0 && !selectedJob) {
      setSelectedJob(jobs[0]);
    }
  }, [jobs]);

  const loadJobs = async () => {
    try {
      const response = await api.get('/presite-jobs');
      setJobs(response.data);
    } catch (error) {
      toast.error('Failed to load presite jobs');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      new_deal_setup: { label: 'New Deal Setup', variant: 'default', className: 'bg-blue-500 text-white' },
      presite: { label: 'Presite', variant: 'default', className: 'bg-green-500 text-white' },
      completed: { label: 'Completed', variant: 'default', className: 'bg-slate-500 text-white' }
    };
    
    const config = statusConfig[status] || statusConfig.new_deal_setup;
    return (
      <Badge variant={config.variant} className={config.className}>
        {config.label}
      </Badge>
    );
  };

  // Filter and search logic
  const filteredJobs = jobs.filter(job => {
    const matchesStatus = filterStatus === 'all' || job.status === filterStatus;
    const matchesSearch = searchQuery === '' || 
      job.job_no.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.client_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.site_address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.rep.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  // Pagination
  const totalPages = Math.ceil(filteredJobs.length / jobsPerPage);
  const startIndex = (currentPage - 1) * jobsPerPage;
  const endIndex = startIndex + jobsPerPage;
  const paginatedJobs = filteredJobs.slice(startIndex, endIndex);

  const handleBinDelete = async (itemId, deleteType) => {
    if (deleteType === 'presite') {
      try {
        const job = jobs.find(j => j.id === itemId);
        await api.delete(`/presite-jobs/${itemId}`);
        
        if (job && job.project_id) {
          await api.delete(`/projects/${job.project_id}`);
        }
        
        toast.success('Presite job deleted successfully');
        if (selectedJob?.id === itemId) {
          setSelectedJob(null);
        }
        loadJobs();
      } catch (error) {
        toast.error('Failed to delete presite job');
      }
    }
  };

  const handleDragStart = (e, job) => {
    e.dataTransfer.setData('itemId', job.id);
    e.dataTransfer.setData('itemName', `${job.job_no} - ${job.client_name}`);
    e.dataTransfer.setData('deleteType', 'presite');
  };

  const handleRowClick = (job) => {
    setSelectedJob(job);
  };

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
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Presite Jobs</h1>
            <p className="text-slate-600">Manage and track presite workflow jobs</p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="mb-6 flex gap-2">
          <Button
            variant={filterStatus === 'all' ? 'default' : 'outline'}
            onClick={() => setFilterStatus('all')}
          >
            All Jobs ({jobs.length})
          </Button>
          <Button
            variant={filterStatus === 'new_deal_setup' ? 'default' : 'outline'}
            onClick={() => setFilterStatus('new_deal_setup')}
          >
            New Deal Setup ({jobs.filter(j => j.status === 'new_deal_setup').length})
          </Button>
          <Button
            variant={filterStatus === 'presite' ? 'default' : 'outline'}
            onClick={() => setFilterStatus('presite')}
          >
            Presite ({jobs.filter(j => j.status === 'presite').length})
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="text-slate-600">Loading jobs...</div>
          </div>
        ) : filteredJobs.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Building2 className="w-12 h-12 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">No jobs found</h3>
              <p className="text-slate-600 mb-4">Get started by creating a new deal setup</p>
              <Button onClick={() => navigate('/new-deal-setup')}>
                <Plus className="w-4 h-4 mr-2" />
                Create New Job
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredJobs.map((job) => {
              return (
                <Card 
                  key={job.id}
                  draggable={true}
                  onDragStart={(e) => handleDragStart(e, job)}
                  className="cursor-move hover:shadow-lg transition-shadow"
                  onClick={() => navigate(`/presite/${job.id}`)}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <CardTitle className="text-lg">{job.job_no}</CardTitle>
                        <CardDescription className="mt-1">{job.client_name}</CardDescription>
                      </div>
                      {getStatusBadge(job.status)}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Building2 className="w-4 h-4" />
                        <span className="truncate">{job.site_address}</span>
                      </div>
                      
                      {job.contract_value && (
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <DollarSign className="w-4 h-4" />
                          <span>${job.contract_value.toLocaleString()}</span>
                        </div>
                      )}
                      
                      {job.ppa_signed_date && (
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <Calendar className="w-4 h-4" />
                          <span>PPA: {new Date(job.ppa_signed_date).toLocaleDateString()}</span>
                        </div>
                      )}
                      
                      <div className="pt-3 border-t flex items-center justify-between text-xs text-slate-500">
                        <span>Rep: {job.rep}</span>
                        {job.client_liaison && <span>Liaison: {job.client_liaison}</span>}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Bin */}
      <DeleteBin onDelete={handleBinDelete} />
    </div>
  );
}
