import { useState, useEffect } from 'react';
import { api } from '@/App';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { LayoutDashboard, FolderKanban, TrendingUp, LogOut, Plus, Menu, X, HardHat } from 'lucide-react';
import { DndContext, closestCorners, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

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

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    
    if (!over) return;
    
    // Extract lead ID and target status
    const leadId = active.id;
    const targetStatus = over.id;
    
    // Find the lead being dragged
    const lead = leads.find(l => l.id === leadId);
    if (!lead || lead.status === targetStatus) return;
    
    // Optimistically update UI
    setLeads(prevLeads => 
      prevLeads.map(l => 
        l.id === leadId ? { ...l, status: targetStatus } : l
      )
    );
    
    // Update backend
    try {
      await api.put(`/leads/${leadId}`, { status: targetStatus });
      toast.success('Lead moved successfully');
    } catch (error) {
      toast.error('Failed to update lead');
      // Revert on error
      loadLeads();
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Require 8px movement before drag starts
      },
    })
  );

  const groupedLeads = {
    new: leads.filter(l => l.status === 'new'),
    contacted: leads.filter(l => l.status === 'contacted'),
    plan_design: leads.filter(l => l.status === 'plan_design'),
    qualified: leads.filter(l => l.status === 'qualified'),
    proposal_sent: leads.filter(l => l.status === 'proposal_sent'),
    won: leads.filter(l => l.status === 'won'),
    lost: leads.filter(l => l.status === 'lost'),
    completed: leads.filter(l => l.status === 'completed')
  };

  // Draggable Lead Card Component
  const DraggableLeadCard = ({ lead }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
      id: lead.id,
    });

    const style = {
      transform: CSS.Transform.toString(transform),
      transition,
      opacity: isDragging ? 0.5 : 1,
    };

    const budgetColor = lead.status === 'new' ? 'text-emerald-600' :
                        lead.status === 'contacted' ? 'text-blue-600' :
                        lead.status === 'plan_design' ? 'text-yellow-600' :
                        lead.status === 'qualified' ? 'text-indigo-600' :
                        lead.status === 'proposal_sent' ? 'text-purple-600' :
                        lead.status === 'won' ? 'text-green-600' :
                        lead.status === 'completed' ? 'text-slate-600' : 'text-red-600';

    return (
      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...listeners}
        className="bg-white rounded-lg p-4 shadow-sm border border-slate-200 hover:shadow-md cursor-grab active:cursor-grabbing transition-all"
        data-testid={`lead-card-${lead.id}`}
      >
        <div onClick={(e) => { e.stopPropagation(); navigate(`/leads/${lead.id}`); }} className="cursor-pointer">
          <h4 className="font-semibold text-slate-900 mb-2">{lead.name}</h4>
          <div className="flex items-center gap-2 text-xs text-slate-600 mb-2">
            <span className="flex items-center gap-1">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"/>
                <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"/>
              </svg>
              {lead.email}
            </span>
          </div>
          <div className="text-xs text-slate-500 mb-2">{lead.phone}</div>
          {lead.budget > 0 && (
            <div className={`text-sm font-semibold ${budgetColor}`}>
              ${lead.budget.toLocaleString()}
            </div>
          )}
        </div>
        <select
          className="w-full mt-3 text-xs px-2 py-1.5 border border-slate-300 rounded"
          value={lead.status}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            e.stopPropagation();
            handleUpdateLeadStatus(lead.id, e.target.value);
          }}
          data-testid={`lead-status-${lead.id}`}
        >
          <option value="new">New Lead</option>
          <option value="contacted">Initial Contact Made</option>
          <option value="plan_design">Plan Design</option>
          <option value="qualified">Qualified</option>
          <option value="proposal_sent">Costing Presented</option>
          <option value="won">PPA Sign Up</option>
          <option value="completed">Contracts/Prestart/Slab Down</option>
          <option value="lost">Lost</option>
        </select>
      </div>
    );
  };

  // Droppable Column Component
  const DroppableColumn = ({ status, title, gradient, leads: columnLeads, testId }) => {
    const { setNodeRef } = useSortable({
      id: status,
    });

    return (
      <div className="w-80 flex-shrink-0">
        <div className={`${gradient} rounded-t-lg p-4 text-white`}>
          <h3 className="font-bold text-lg">{title}</h3>
          <p className="text-sm opacity-90">{columnLeads.length} deals</p>
        </div>
        <div 
          ref={setNodeRef}
          className="bg-slate-100 p-3 space-y-3 min-h-[600px] rounded-b-lg" 
          data-testid={testId}
        >
          <SortableContext items={columnLeads.map(l => l.id)} strategy={verticalListSortingStrategy}>
            {columnLeads.map((lead) => (
              <DraggableLeadCard key={lead.id} lead={lead} />
            ))}
          </SortableContext>
          {status === 'new' && (
            <button
              onClick={() => setShowDialog(true)}
              className="w-full p-4 border-2 border-dashed border-slate-300 rounded-lg text-slate-500 hover:border-emerald-500 hover:text-emerald-600 transition-colors"
            >
              + Add a deal
            </button>
          )}
        </div>
      </div>
    );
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

        {/* Kanban Board */}
        <DndContext 
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragEnd={handleDragEnd}
        >
          <div className="overflow-x-auto pb-4">
            <SortableContext items={Object.keys(groupedLeads)} strategy={verticalListSortingStrategy}>
              <div className="flex gap-4 min-w-max">
            {/* New Lead Column */}
            <div className="w-80 flex-shrink-0">
              <div className="bg-gradient-to-br from-emerald-400 to-teal-500 rounded-t-lg p-4 text-white">
                <h3 className="font-bold text-lg">New Lead</h3>
                <p className="text-sm opacity-90">{groupedLeads.new.length} deals</p>
              </div>
              <div className="bg-slate-100 p-3 space-y-3 min-h-[600px] rounded-b-lg" data-testid="column-new">
                {groupedLeads.new.map((lead) => (
                  <div
                    key={lead.id}
                    className="bg-white rounded-lg p-4 shadow-sm border border-slate-200 hover:shadow-md cursor-pointer transition-all"
                    onClick={() => navigate(`/leads/${lead.id}`)}
                    data-testid={`lead-card-${lead.id}`}
                  >
                    <h4 className="font-semibold text-slate-900 mb-2">{lead.name}</h4>
                    <div className="flex items-center gap-2 text-xs text-slate-600 mb-2">
                      <span className="flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"/>
                          <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"/>
                        </svg>
                        {lead.email}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mb-2">{lead.phone}</div>
                    {lead.budget > 0 && (
                      <div className="text-sm font-semibold text-emerald-600">
                        ${lead.budget.toLocaleString()}
                      </div>
                    )}
                    <select
                      className="w-full mt-3 text-xs px-2 py-1.5 border border-slate-300 rounded"
                      value={lead.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleUpdateLeadStatus(lead.id, e.target.value);
                      }}
                      data-testid={`lead-status-${lead.id}`}
                    >
                      <option value="new">New Lead</option>
                      <option value="contacted">Initial Contact Made</option>
                      <option value="plan_design">Plan Design</option>
                      <option value="qualified">Qualified</option>
                      <option value="proposal_sent">Costing Presented</option>
                      <option value="won">PPA Sign Up</option>
                      <option value="completed">Contracts/Prestart/Slab Down</option>
                      <option value="lost">Lost</option>
                    </select>
                  </div>
                ))}
                <button
                  onClick={() => setShowDialog(true)}
                  className="w-full p-4 border-2 border-dashed border-slate-300 rounded-lg text-slate-500 hover:border-emerald-500 hover:text-emerald-600 transition-colors"
                >
                  + Add a deal
                </button>
              </div>
            </div>

            {/* Initial Contact Made Column */}
            <div className="w-80 flex-shrink-0">
              <div className="bg-gradient-to-br from-blue-400 to-blue-600 rounded-t-lg p-4 text-white">
                <h3 className="font-bold text-lg">Initial Contact Made</h3>
                <p className="text-sm opacity-90">{groupedLeads.contacted.length} deals</p>
              </div>
              <div className="bg-slate-100 p-3 space-y-3 min-h-[600px] rounded-b-lg" data-testid="column-contacted">
                {groupedLeads.contacted.map((lead) => (
                  <div
                    key={lead.id}
                    className="bg-white rounded-lg p-4 shadow-sm border border-slate-200 hover:shadow-md cursor-pointer transition-all"
                    onClick={() => navigate(`/leads/${lead.id}`)}
                    data-testid={`lead-card-${lead.id}`}
                  >
                    <h4 className="font-semibold text-slate-900 mb-2">{lead.name}</h4>
                    <div className="flex items-center gap-2 text-xs text-slate-600 mb-2">
                      <span className="flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"/>
                          <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"/>
                        </svg>
                        {lead.email}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mb-2">{lead.phone}</div>
                    {lead.budget > 0 && (
                      <div className="text-sm font-semibold text-blue-600">
                        ${lead.budget.toLocaleString()}
                      </div>
                    )}
                    <select
                      className="w-full mt-3 text-xs px-2 py-1.5 border border-slate-300 rounded"
                      value={lead.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleUpdateLeadStatus(lead.id, e.target.value);
                      }}
                      data-testid={`lead-status-${lead.id}`}
                    >
                      <option value="new">New Lead</option>
                      <option value="contacted">Initial Contact Made</option>
                      <option value="plan_design">Plan Design</option>
                      <option value="qualified">Qualified</option>
                      <option value="proposal_sent">Costing Presented</option>
                      <option value="won">PPA Sign Up</option>
                      <option value="completed">Contracts/Prestart/Slab Down</option>
                      <option value="lost">Lost</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Plan Design Column */}
            <div className="w-80 flex-shrink-0">
              <div className="bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-t-lg p-4 text-white">
                <h3 className="font-bold text-lg">Plan Design</h3>
                <p className="text-sm opacity-90">{groupedLeads.plan_design.length} deals</p>
              </div>
              <div className="bg-slate-100 p-3 space-y-3 min-h-[600px] rounded-b-lg" data-testid="column-plan-design">
                {groupedLeads.plan_design.map((lead) => (
                  <div
                    key={lead.id}
                    className="bg-white rounded-lg p-4 shadow-sm border border-slate-200 hover:shadow-md cursor-pointer transition-all"
                    onClick={() => navigate(`/leads/${lead.id}`)}
                    data-testid={`lead-card-${lead.id}`}
                  >
                    <h4 className="font-semibold text-slate-900 mb-2">{lead.name}</h4>
                    <div className="flex items-center gap-2 text-xs text-slate-600 mb-2">
                      <span className="flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"/>
                          <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"/>
                        </svg>
                        {lead.email}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mb-2">{lead.phone}</div>
                    {lead.budget > 0 && (
                      <div className="text-sm font-semibold text-yellow-600">
                        ${lead.budget.toLocaleString()}
                      </div>
                    )}
                    <select
                      className="w-full mt-3 text-xs px-2 py-1.5 border border-slate-300 rounded"
                      value={lead.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleUpdateLeadStatus(lead.id, e.target.value);
                      }}
                      data-testid={`lead-status-${lead.id}`}
                    >
                      <option value="new">New Lead</option>
                      <option value="contacted">Initial Contact Made</option>
                      <option value="plan_design">Plan Design</option>
                      <option value="qualified">Qualified</option>
                      <option value="proposal_sent">Costing Presented</option>
                      <option value="won">PPA Sign Up</option>
                      <option value="completed">Contracts/Prestart/Slab Down</option>
                      <option value="lost">Lost</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Qualified Column */}
            <div className="w-80 flex-shrink-0">
              <div className="bg-gradient-to-br from-purple-400 to-purple-600 rounded-t-lg p-4 text-white">
                <h3 className="font-bold text-lg">Qualified</h3>
                <p className="text-sm opacity-90">{groupedLeads.qualified.length} deals</p>
              </div>
              <div className="bg-slate-100 p-3 space-y-3 min-h-[600px] rounded-b-lg" data-testid="column-qualified">
                {groupedLeads.qualified.map((lead) => (
                  <div
                    key={lead.id}
                    className="bg-white rounded-lg p-4 shadow-sm border border-slate-200 hover:shadow-md cursor-pointer transition-all"
                    onClick={() => navigate(`/leads/${lead.id}`)}
                    data-testid={`lead-card-${lead.id}`}
                  >
                    <h4 className="font-semibold text-slate-900 mb-2">{lead.name}</h4>
                    <div className="flex items-center gap-2 text-xs text-slate-600 mb-2">
                      <span className="flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"/>
                          <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"/>
                        </svg>
                        {lead.email}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mb-2">{lead.phone}</div>
                    {lead.budget > 0 && (
                      <div className="text-sm font-semibold text-purple-600">
                        ${lead.budget.toLocaleString()}
                      </div>
                    )}
                    <select
                      className="w-full mt-3 text-xs px-2 py-1.5 border border-slate-300 rounded"
                      value={lead.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleUpdateLeadStatus(lead.id, e.target.value);
                      }}
                      data-testid={`lead-status-${lead.id}`}
                    >
                      <option value="new">New Lead</option>
                      <option value="contacted">Initial Contact Made</option>
                      <option value="plan_design">Plan Design</option>
                      <option value="qualified">Qualified</option>
                      <option value="proposal_sent">Costing Presented</option>
                      <option value="won">PPA Sign Up</option>
                      <option value="completed">Contracts/Prestart/Slab Down</option>
                      <option value="lost">Lost</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Costing Presented Column */}
            <div className="w-80 flex-shrink-0">
              <div className="bg-gradient-to-br from-orange-400 to-orange-600 rounded-t-lg p-4 text-white">
                <h3 className="font-bold text-lg">Costing Presented to Client</h3>
                <p className="text-sm opacity-90">{groupedLeads.proposal_sent.length} deals</p>
              </div>
              <div className="bg-slate-100 p-3 space-y-3 min-h-[600px] rounded-b-lg" data-testid="column-proposal">
                {groupedLeads.proposal_sent.map((lead) => (
                  <div
                    key={lead.id}
                    className="bg-white rounded-lg p-4 shadow-sm border border-slate-200 hover:shadow-md cursor-pointer transition-all"
                    onClick={() => navigate(`/leads/${lead.id}`)}
                    data-testid={`lead-card-${lead.id}`}
                  >
                    <h4 className="font-semibold text-slate-900 mb-2">{lead.name}</h4>
                    <div className="flex items-center gap-2 text-xs text-slate-600 mb-2">
                      <span className="flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"/>
                          <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"/>
                        </svg>
                        {lead.email}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mb-2">{lead.phone}</div>
                    {lead.budget > 0 && (
                      <div className="text-sm font-semibold text-orange-600">
                        ${lead.budget.toLocaleString()}
                      </div>
                    )}
                    <select
                      className="w-full mt-3 text-xs px-2 py-1.5 border border-slate-300 rounded"
                      value={lead.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleUpdateLeadStatus(lead.id, e.target.value);
                      }}
                      data-testid={`lead-status-${lead.id}`}
                    >
                      <option value="new">New Lead</option>
                      <option value="contacted">Initial Contact Made</option>
                      <option value="plan_design">Plan Design</option>
                      <option value="qualified">Qualified</option>
                      <option value="proposal_sent">Costing Presented</option>
                      <option value="won">PPA Sign Up</option>
                      <option value="completed">Contracts/Prestart/Slab Down</option>
                      <option value="lost">Lost</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Won Column */}
            <div className="w-80 flex-shrink-0">
              <div className="bg-gradient-to-br from-green-500 to-green-700 rounded-t-lg p-4 text-white">
                <h3 className="font-bold text-lg">PPA Sign Up</h3>
                <p className="text-sm opacity-90">{groupedLeads.won.length} deals</p>
              </div>
              <div className="bg-slate-100 p-3 space-y-3 min-h-[600px] rounded-b-lg" data-testid="column-won">
                {groupedLeads.won.map((lead) => (
                  <div
                    key={lead.id}
                    className="bg-white rounded-lg p-4 shadow-sm border border-slate-200 hover:shadow-md cursor-pointer transition-all"
                    onClick={() => navigate(`/leads/${lead.id}`)}
                    data-testid={`lead-card-${lead.id}`}
                  >
                    <h4 className="font-semibold text-slate-900 mb-2">{lead.name}</h4>
                    <div className="flex items-center gap-2 text-xs text-slate-600 mb-2">
                      <span className="flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"/>
                          <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"/>
                        </svg>
                        {lead.email}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mb-2">{lead.phone}</div>
                    {lead.budget > 0 && (
                      <div className="text-sm font-semibold text-green-600">
                        ${lead.budget.toLocaleString()}
                      </div>
                    )}
                    <select
                      className="w-full mt-3 text-xs px-2 py-1.5 border border-slate-300 rounded"
                      value={lead.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleUpdateLeadStatus(lead.id, e.target.value);
                      }}
                      data-testid={`lead-status-${lead.id}`}
                    >
                      <option value="new">New Lead</option>
                      <option value="contacted">Initial Contact Made</option>
                      <option value="plan_design">Plan Design</option>
                      <option value="qualified">Qualified</option>
                      <option value="proposal_sent">Costing Presented</option>
                      <option value="won">PPA Sign Up</option>
                      <option value="completed">Contracts/Prestart/Slab Down</option>
                      <option value="lost">Lost</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Completed Column */}
            <div className="w-80 flex-shrink-0">
              <div className="bg-gradient-to-br from-slate-500 to-slate-700 rounded-t-lg p-4 text-white">
                <h3 className="font-bold text-lg">Contracts/Prestart/Slab Down</h3>
                <p className="text-sm opacity-90">{groupedLeads.completed.length} deals</p>
              </div>
              <div className="bg-slate-100 p-3 space-y-3 min-h-[600px] rounded-b-lg" data-testid="column-completed">
                {groupedLeads.completed.map((lead) => (
                  <div
                    key={lead.id}
                    className="bg-white rounded-lg p-4 shadow-sm border border-slate-200 hover:shadow-md cursor-pointer transition-all"
                    onClick={() => navigate(`/leads/${lead.id}`)}
                    data-testid={`lead-card-${lead.id}`}
                  >
                    <h4 className="font-semibold text-slate-900 mb-2">{lead.name}</h4>
                    <div className="flex items-center gap-2 text-xs text-slate-600 mb-2">
                      <span className="flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"/>
                          <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"/>
                        </svg>
                        {lead.email}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mb-2">{lead.phone}</div>
                    {lead.budget > 0 && (
                      <div className="text-sm font-semibold text-slate-600">
                        ${lead.budget.toLocaleString()}
                      </div>
                    )}
                    <select
                      className="w-full mt-3 text-xs px-2 py-1.5 border border-slate-300 rounded"
                      value={lead.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleUpdateLeadStatus(lead.id, e.target.value);
                      }}
                      data-testid={`lead-status-${lead.id}`}
                    >
                      <option value="new">New Lead</option>
                      <option value="contacted">Initial Contact Made</option>
                      <option value="plan_design">Plan Design</option>
                      <option value="qualified">Qualified</option>
                      <option value="proposal_sent">Costing Presented</option>
                      <option value="won">PPA Sign Up</option>
                      <option value="completed">Contracts/Prestart/Slab Down</option>
                      <option value="lost">Lost</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Lost Column */}
            <div className="w-80 flex-shrink-0">
              <div className="bg-gradient-to-br from-red-500 to-red-700 rounded-t-lg p-4 text-white">
                <h3 className="font-bold text-lg">Lost</h3>
                <p className="text-sm opacity-90">{groupedLeads.lost.length} deals</p>
              </div>
              <div className="bg-slate-100 p-3 space-y-3 min-h-[600px] rounded-b-lg" data-testid="column-lost">
                {groupedLeads.lost.map((lead) => (
                  <div
                    key={lead.id}
                    className="bg-white rounded-lg p-4 shadow-sm border border-slate-200 hover:shadow-md cursor-pointer transition-all"
                    onClick={() => navigate(`/leads/${lead.id}`)}
                    data-testid={`lead-card-${lead.id}`}
                  >
                    <h4 className="font-semibold text-slate-900 mb-2">{lead.name}</h4>
                    <div className="flex items-center gap-2 text-xs text-slate-600 mb-2">
                      <span className="flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"/>
                          <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"/>
                        </svg>
                        {lead.email}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mb-2">{lead.phone}</div>
                    {lead.budget > 0 && (
                      <div className="text-sm font-semibold text-red-600">
                        ${lead.budget.toLocaleString()}
                      </div>
                    )}
                    <select
                      className="w-full mt-3 text-xs px-2 py-1.5 border border-slate-300 rounded"
                      value={lead.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleUpdateLeadStatus(lead.id, e.target.value);
                      }}
                      data-testid={`lead-status-${lead.id}`}
                    >
                      <option value="new">New Lead</option>
                      <option value="contacted">Initial Contact Made</option>
                      <option value="plan_design">Plan Design</option>
                      <option value="qualified">Qualified</option>
                      <option value="proposal_sent">Costing Presented</option>
                      <option value="won">PPA Sign Up</option>
                      <option value="completed">Contracts/Prestart/Slab Down</option>
                      <option value="lost">Lost</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}