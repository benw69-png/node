import { useState, useEffect } from 'react';
import { api } from '@/App';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { LayoutDashboard, FolderKanban, TrendingUp, LogOut, Plus, Menu, X, HardHat } from 'lucide-react';

export default function CRMPage({ user, onLogout }) {
  const navigate = useNavigate();
  const [leads, setLeads] = useState([]);
  const [showDialog, setShowDialog] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newLead, setNewLead] = useState({
    name: '',
    email: '',
    phone: '',
    status: 'new',
    source: '',
    notes: '',
    budget: 0
  });

  useEffect(() => {
    loadLeads();
  }, []);

  const loadLeads = async () => {
    try {
      const res = await api.get('/leads');
      setLeads(res.data);
    } catch (error) {
      toast.error('Failed to load leads');
    }
  };

  const handleCreateLead = async (e) => {
    e.preventDefault();
    try {
      await api.post('/leads', newLead);
      toast.success('Lead created successfully');
      setShowDialog(false);
      setNewLead({
        name: '',
        email: '',
        phone: '',
        status: 'new',
        source: '',
        notes: '',
        budget: 0
      });
      loadLeads();
    } catch (error) {
      toast.error('Failed to create lead');
    }
  };

  const handleUpdateLeadStatus = async (leadId, newStatus) => {
    try {
      await api.put(`/leads/${leadId}`, { status: newStatus });
      toast.success('Lead updated');
      loadLeads();
    } catch (error) {
      toast.error('Failed to update lead');
    }
  };

  const groupedLeads = {
    new: leads.filter(l => l.status === 'new'),
    contacted: leads.filter(l => l.status === 'contacted'),
    qualified: leads.filter(l => l.status === 'qualified'),
    proposal_sent: leads.filter(l => l.status === 'proposal_sent'),
    won: leads.filter(l => l.status === 'won'),
    lost: leads.filter(l => l.status === 'lost')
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
          <p className="text-slate-400 text-sm mt-1">Construction Management</p>
        </div>
        <nav className="p-4">
          <a href="/" className="sidebar-item" data-testid="nav-dashboard">
            <LayoutDashboard className="w-5 h-5" />
            Dashboard
          </a>
          <a href="/projects" className="sidebar-item" data-testid="nav-projects">
            <FolderKanban className="w-5 h-5" />
            Projects
          </a>
          <a href="/workflow-admin" className="sidebar-item" data-testid="nav-workflow">
            <HardHat className="w-5 h-5" />
            Workflow Admin
          </a>
          <a href="/crm" className="sidebar-item active" data-testid="nav-crm">
            <TrendingUp className="w-5 h-5" />
            CRM & Leads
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
            <h1 className="text-4xl font-bold text-slate-900 mb-2" data-testid="crm-title">CRM & Lead Management</h1>
            <p className="text-slate-600">Track and manage your sales pipeline</p>
          </div>
          <Dialog open={showDialog} onOpenChange={setShowDialog}>
            <DialogTrigger asChild>
              <Button className="bg-blue-900 hover:bg-blue-800" data-testid="create-lead-button">
                <Plus className="w-5 h-5 mr-2" />
                New Lead
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Lead</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateLead} className="space-y-4 mt-4">
                <div>
                  <Label>Name</Label>
                  <Input
                    data-testid="lead-name-input"
                    value={newLead.name}
                    onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    type="email"
                    data-testid="lead-email-input"
                    value={newLead.email}
                    onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    data-testid="lead-phone-input"
                    value={newLead.phone}
                    onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Source</Label>
                  <Input
                    data-testid="lead-source-input"
                    placeholder="e.g., Website, Referral, Advertisement"
                    value={newLead.source}
                    onChange={(e) => setNewLead({ ...newLead, source: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>Budget ($)</Label>
                  <Input
                    type="number"
                    data-testid="lead-budget-input"
                    value={newLead.budget}
                    onChange={(e) => setNewLead({ ...newLead, budget: parseFloat(e.target.value) })}
                  />
                </div>
                <div>
                  <Label>Notes</Label>
                  <textarea
                    data-testid="lead-notes-input"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md"
                    rows="3"
                    value={newLead.notes}
                    onChange={(e) => setNewLead({ ...newLead, notes: e.target.value })}
                  />
                </div>
                <Button type="submit" className="w-full bg-blue-900 hover:bg-blue-800" data-testid="submit-lead-button">
                  Create Lead
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Pipeline Overview */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-blue-500">
            <div className="text-2xl font-bold text-slate-900">{groupedLeads.new.length}</div>
            <div className="text-sm text-slate-600 mt-1">New</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-yellow-500">
            <div className="text-2xl font-bold text-slate-900">{groupedLeads.contacted.length}</div>
            <div className="text-sm text-slate-600 mt-1">Contacted</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-purple-500">
            <div className="text-2xl font-bold text-slate-900">{groupedLeads.qualified.length}</div>
            <div className="text-sm text-slate-600 mt-1">Qualified</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-orange-500">
            <div className="text-2xl font-bold text-slate-900">{groupedLeads.proposal_sent.length}</div>
            <div className="text-sm text-slate-600 mt-1">Proposal Sent</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-green-500">
            <div className="text-2xl font-bold text-slate-900">{groupedLeads.won.length}</div>
            <div className="text-sm text-slate-600 mt-1">Won</div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-red-500">
            <div className="text-2xl font-bold text-slate-900">{groupedLeads.lost.length}</div>
            <div className="text-sm text-slate-600 mt-1">Lost</div>
          </div>
        </div>

        {/* Leads List */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-xl font-bold text-slate-900 mb-6">All Leads</h2>
          <div className="space-y-4" data-testid="leads-list">
            {leads.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No leads yet. Create your first lead to get started.</p>
            ) : (
              leads.map((lead) => (
                <div 
                  key={lead.id} 
                  className="border border-slate-200 rounded-lg p-4 hover:border-blue-500 hover:shadow-md transition-all cursor-pointer" 
                  onClick={() => navigate(`/leads/${lead.id}`)}
                  data-testid={`lead-card-${lead.id}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="font-bold text-lg text-slate-900">{lead.name}</h3>
                      <p className="text-sm text-slate-600 mt-1">{lead.email} • {lead.phone}</p>
                      <p className="text-sm text-slate-600 mt-1">
                        <span className="font-medium">Source:</span> {lead.source}
                      </p>
                      {lead.budget > 0 && (
                        <p className="text-sm font-semibold text-blue-600 mt-1">
                          Budget: ${lead.budget.toLocaleString()}
                        </p>
                      )}
                      {lead.notes && (
                        <p className="text-sm text-slate-600 mt-2">{lead.notes}</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`status-badge status-${lead.status}`}>
                        {lead.status.replace('_', ' ')}
                      </span>
                      <select
                        data-testid={`lead-status-select-${lead.id}`}
                        className="text-sm px-2 py-1 border border-slate-300 rounded"
                        value={lead.status}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleUpdateLeadStatus(lead.id, e.target.value);
                        }}
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="qualified">Qualified</option>
                        <option value="proposal_sent">Proposal Sent</option>
                        <option value="won">Won</option>
                        <option value="lost">Lost</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}