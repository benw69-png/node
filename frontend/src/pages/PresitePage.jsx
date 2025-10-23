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
      onsite: { label: 'Onsite Projects', variant: 'default', className: 'bg-purple-500 text-white' },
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
    // Default "all" filter excludes completed and onsite jobs
    const matchesStatus = filterStatus === 'all' 
      ? (job.status !== 'completed' && job.status !== 'onsite')
      : job.status === filterStatus;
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

  const handleRowDoubleClick = (job) => {
    navigate(`/presite/${job.id}`);
  };

  const handleStatusChange = async (jobId, newStatus, e) => {
    // Stop event propagation to prevent row click
    e.stopPropagation();
    
    try {
      // Update the presite job status
      await api.put(`/presite-jobs/${jobId}`, { status: newStatus });
      
      // Also update the associated project status if exists
      const job = jobs.find(j => j.id === jobId);
      if (job && job.project_id) {
        try {
          let projectStatus = 'planning';
          if (newStatus === 'presite') {
            projectStatus = 'presite';
          } else if (newStatus === 'onsite') {
            projectStatus = 'in_progress'; // Onsite = project in progress
          } else if (newStatus === 'completed') {
            projectStatus = 'completed'; // Completed presite job
          } else if (newStatus === 'new_deal_setup') {
            projectStatus = 'planning';
          }
          
          // Fetch current project data first
          const projectRes = await api.get(`/projects/${job.project_id}`);
          const currentProject = projectRes.data;
          
          // Update with full project data
          await api.put(`/projects/${job.project_id}`, {
            ...currentProject,
            status: projectStatus
          });
        } catch (projectError) {
          console.warn('Project update failed:', projectError);
          // Don't fail the whole operation if project update fails
        }
      }
      
      toast.success('Status updated successfully');
      loadJobs(); // Reload to reflect changes
    } catch (error) {
      toast.error('Failed to update status');
      console.error(error);
    }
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
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Presite Jobs</h1>
            <p className="text-slate-600">Manage and track presite workflow jobs</p>
          </div>
          <Button onClick={() => navigate('/new-deal-setup')} className="bg-blue-900 hover:bg-blue-800">
            <Plus className="w-5 h-5 mr-2" />
            New Job
          </Button>
        </div>

        {/* Search and Filter Bar */}
        <div className="mb-6 flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              placeholder="Search by job no., client, address, or rep..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant={filterStatus === 'all' ? 'default' : 'outline'}
              onClick={() => {
                setFilterStatus('all');
                setCurrentPage(1);
              }}
              size="sm"
            >
              Active ({jobs.filter(j => j.status !== 'completed' && j.status !== 'onsite').length})
            </Button>
            <Button
              variant={filterStatus === 'new_deal_setup' ? 'default' : 'outline'}
              onClick={() => {
                setFilterStatus('new_deal_setup');
                setCurrentPage(1);
              }}
              size="sm"
            >
              New Deal ({jobs.filter(j => j.status === 'new_deal_setup').length})
            </Button>
            <Button
              variant={filterStatus === 'presite' ? 'default' : 'outline'}
              onClick={() => {
                setFilterStatus('presite');
                setCurrentPage(1);
              }}
              size="sm"
            >
              Presite ({jobs.filter(j => j.status === 'presite').length})
            </Button>
            <Button
              variant={filterStatus === 'onsite' ? 'default' : 'outline'}
              onClick={() => {
                setFilterStatus('onsite');
                setCurrentPage(1);
              }}
              size="sm"
            >
              Onsite ({jobs.filter(j => j.status === 'onsite').length})
            </Button>
            <Button
              variant={filterStatus === 'completed' ? 'default' : 'outline'}
              onClick={() => {
                setFilterStatus('completed');
                setCurrentPage(1);
              }}
              size="sm"
            >
              Completed ({jobs.filter(j => j.status === 'completed').length})
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="text-slate-600">Loading jobs...</div>
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
            <Building2 className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">No jobs found</h3>
            <p className="text-slate-600 mb-4">
              {searchQuery ? 'Try adjusting your search criteria' : 'Get started by creating a new deal setup'}
            </p>
            {!searchQuery && (
              <Button onClick={() => navigate('/new-deal-setup')}>
                <Plus className="w-4 h-4 mr-2" />
                Create New Job
              </Button>
            )}
          </div>
        ) : (
          <div className="flex gap-6">
            {/* Table View */}
            <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                💡 <strong>Tip:</strong> Single-click to preview, double-click to open full details
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Job No.</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Client</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Site Address</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Contract Value</th>
                      <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedJobs.map((job) => (
                      <tr
                        key={job.id}
                        draggable={true}
                        onDragStart={(e) => handleDragStart(e, job)}
                        onClick={() => handleRowClick(job)}
                        onDoubleClick={() => handleRowDoubleClick(job)}
                        className={`border-b border-slate-100 cursor-pointer transition-colors ${
                          selectedJob?.id === job.id
                            ? 'bg-blue-50 hover:bg-blue-100'
                            : 'hover:bg-slate-50'
                        }`}
                        title="Double-click to open job details"
                      >
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-900">{job.job_no}</span>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{job.client_name}</td>
                        <td className="py-3 px-4 text-slate-600 text-sm">{job.site_address}</td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-blue-600">
                            ${job.contract_value ? job.contract_value.toLocaleString() : '—'}
                          </span>
                        </td>
                        <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={job.status}
                            onChange={(e) => handleStatusChange(job.id, e.target.value, e)}
                            onClick={(e) => e.stopPropagation()}
                            className={`px-3 py-1.5 rounded-md text-sm font-semibold border-0 cursor-pointer focus:ring-2 focus:ring-blue-500 ${
                              job.status === 'new_deal_setup' 
                                ? 'bg-blue-500 text-white' 
                                : job.status === 'presite' 
                                ? 'bg-green-500 text-white' 
                                : job.status === 'onsite'
                                ? 'bg-purple-500 text-white'
                                : 'bg-slate-500 text-white'
                            }`}
                          >
                            <option value="new_deal_setup">New Deal Setup</option>
                            <option value="presite">Presite</option>
                            <option value="onsite">Onsite Projects</option>
                            <option value="completed">Completed</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between bg-slate-50">
                <div className="text-sm text-slate-600">
                  Showing {startIndex + 1}-{Math.min(endIndex, filteredJobs.length)} of {filteredJobs.length} jobs
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setCurrentPage(pageNum)}
                          className="w-10"
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>

            {/* Quick Preview Panel */}
            <div className="w-96 bg-slate-50 rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col">
              {selectedJob ? (
                <>
                  <div className="mb-4">
                    <div className="text-sm text-slate-600 mb-2">Quick Preview</div>
                    {getStatusBadge(selectedJob.status)}
                  </div>

                  <div className="mb-6">
                    <h2 className="text-2xl font-bold text-slate-900 mb-1">{selectedJob.job_no}</h2>
                    <p className="text-slate-600">{selectedJob.client_name}</p>
                  </div>

                  <div className="flex-1 space-y-4 overflow-y-auto">
                    <div>
                      <div className="text-xs font-semibold text-slate-500 uppercase mb-1">Site Address</div>
                      <div className="text-sm text-slate-900">{selectedJob.site_address}</div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-slate-500 uppercase mb-1">Sales Rep</div>
                      <div className="text-sm text-slate-900">{selectedJob.rep}</div>
                    </div>

                    {selectedJob.client_liaison && (
                      <div>
                        <div className="text-xs font-semibold text-slate-500 uppercase mb-1">Client Liaison</div>
                        <div className="text-sm text-slate-900">{selectedJob.client_liaison}</div>
                      </div>
                    )}

                    {selectedJob.client_email && (
                      <div>
                        <div className="text-xs font-semibold text-slate-500 uppercase mb-1">Email</div>
                        <div className="text-sm text-slate-900 flex items-center gap-2">
                          <Mail className="w-4 h-4 text-slate-400" />
                          {selectedJob.client_email}
                        </div>
                      </div>
                    )}

                    {selectedJob.client_phone && (
                      <div>
                        <div className="text-xs font-semibold text-slate-500 uppercase mb-1">Phone</div>
                        <div className="text-sm text-slate-900 flex items-center gap-2">
                          <Phone className="w-4 h-4 text-slate-400" />
                          {selectedJob.client_phone}
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="text-xs font-semibold text-slate-500 uppercase mb-1">Contract Value</div>
                      <div className="text-2xl font-bold text-blue-600">
                        ${selectedJob.contract_value ? selectedJob.contract_value.toLocaleString() : '—'}
                      </div>
                    </div>

                    {(selectedJob.siteworks || selectedJob.optional_extras) && (
                      <>
                        {selectedJob.siteworks && (
                          <div>
                            <div className="text-xs font-semibold text-slate-500 uppercase mb-1">Siteworks</div>
                            <div className="text-sm font-semibold text-slate-900">
                              ${selectedJob.siteworks.toLocaleString()}
                            </div>
                          </div>
                        )}
                        {selectedJob.optional_extras && (
                          <div>
                            <div className="text-xs font-semibold text-slate-500 uppercase mb-1">Optional Extras</div>
                            <div className="text-sm font-semibold text-slate-900">
                              ${selectedJob.optional_extras.toLocaleString()}
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {selectedJob.ppa_signed_date && (
                      <div>
                        <div className="text-xs font-semibold text-slate-500 uppercase mb-1">PPA Signed</div>
                        <div className="text-sm text-slate-900 flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          {new Date(selectedJob.ppa_signed_date).toLocaleDateString('en-AU', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-6 pt-6 border-t border-slate-200 space-y-2">
                    <Button
                      onClick={() => navigate(`/presite/${selectedJob.id}`)}
                      className="w-full bg-blue-600 hover:bg-blue-700"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View Full Details
                    </Button>
                    <Button
                      onClick={() => navigate(`/presite/${selectedJob.id}`)}
                      variant="outline"
                      className="w-full"
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Quick Edit
                    </Button>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center h-full text-slate-400">
                  <div className="text-center">
                    <Building2 className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Select a job to preview</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Delete Bin */}
      <DeleteBin onDelete={handleBinDelete} />
    </div>
  );
}
