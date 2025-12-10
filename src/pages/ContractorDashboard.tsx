import React, { useState, useEffect } from 'react';
import { Project, ExpenseForm, PaymentRequestForm, MilestoneReportForm, Notification } from '../types';
import { ProjectService } from '../services/projectService';
import DashboardProjectCard from '../components/DashboardProjectCard';
import MilestoneReportFormComponent from '../components/MilestoneReportForm';
import ExpenseFormComponent from '../components/ExpenseForm';
import PaymentRequestModal from '../components/PaymentRequestModal';
import MessagingPanel from '../components/MessagingPanel';
import NotificationToast from '../components/NotificationToast';

const ContractorDashboard: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showMilestoneReport, setShowMilestoneReport] = useState(false);
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showMessagingPanel, setShowMessagingPanel] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedMilestoneId, setSelectedMilestoneId] = useState<string>('');
  const [selectedMilestoneTitle, setSelectedMilestoneTitle] = useState<string>('');

  // Mock current user - replace with actual auth
  const currentUser = {
    id: 'contractor-123',
    name: 'John Contractor',
    role: 'contractor' as const,
  };

  const loadProjects = async () => {
    try {
      const contractorProjects = await ProjectService.getContractorProjects(currentUser.id);
      setProjects(contractorProjects);
    } catch (error) {
      console.error('Error loading projects:', error);
    }
  };

  const loadNotifications = async () => {
    try {
      const userNotifications = await ProjectService.getUserNotifications(currentUser.id);
      setNotifications(userNotifications);
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  };

  useEffect(() => {
    const initializeData = async () => {
      setLoading(true);
      await Promise.all([loadProjects(), loadNotifications()]);
      setLoading(false);
    };
    initializeData();

    // Set up periodic refresh (every 30 seconds)
    const interval = setInterval(() => {
      loadProjects();
      loadNotifications();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleViewProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    setShowMessagingPanel(true);
  };

  const handleSubmitReport = (projectId: string) => {
    const project = projects.find(p => p.id === projectId);
    if (project?.nextMilestone) {
      setSelectedProjectId(projectId);
      setSelectedMilestoneId(project.nextMilestone.id);
      setSelectedMilestoneTitle(project.nextMilestone.title);
      setShowMilestoneReport(true);
    }
  };

  const handleRequestPayment = (projectId: string) => {
    setSelectedProjectId(projectId);
    setShowPaymentModal(true);
  };

  const handleLogExpense = (projectId: string) => {
    setSelectedProjectId(projectId);
    setShowExpenseForm(true);
  };

  const handleMilestoneReportSubmit = async (report: MilestoneReportForm) => {
    try {
      await ProjectService.submitMilestoneReport(selectedProjectId, selectedMilestoneId, report);
      setShowMilestoneReport(false);
      setSelectedProjectId('');
      setSelectedMilestoneId('');
      setSelectedMilestoneTitle('');
      await loadProjects();
      
      // Show success notification
      const newNotification: Notification = {
        id: Date.now().toString(),
        userId: currentUser.id,
        type: 'milestone_report',
        title: 'Report Submitted',
        message: 'Milestone completion report submitted successfully',
        data: {},
        read: false,
        createdAt: new Date(),
      };
      setNotifications(prev => [newNotification, ...prev]);
    } catch (error) {
      console.error('Error submitting milestone report:', error);
    }
  };

  const handleExpenseSubmit = async (expense: ExpenseForm) => {
    try {
      await ProjectService.submitExpense(selectedProjectId, expense);
      setShowExpenseForm(false);
      setSelectedProjectId('');
      await loadProjects();
      
      // Show success notification
      const newNotification: Notification = {
        id: Date.now().toString(),
        userId: currentUser.id,
        type: 'expense_submitted',
        title: 'Expense Logged',
        message: 'Expense submitted successfully',
        data: {},
        read: false,
        createdAt: new Date(),
      };
      setNotifications(prev => [newNotification, ...prev]);
    } catch (error) {
      console.error('Error submitting expense:', error);
    }
  };

  const handlePaymentRequestSubmit = async (request: PaymentRequestForm) => {
    try {
      await ProjectService.submitPaymentRequest(selectedProjectId, request);
      setShowPaymentModal(false);
      setSelectedProjectId('');
      await loadProjects();
      
      // Show success notification
      const newNotification: Notification = {
        id: Date.now().toString(),
        userId: currentUser.id,
        type: 'payment_request',
        title: 'Payment Requested',
        message: 'Payment request submitted successfully',
        data: {},
        read: false,
        createdAt: new Date(),
      };
      setNotifications(prev => [newNotification, ...prev]);
    } catch (error) {
      console.error('Error submitting payment request:', error);
    }
  };

  const dismissNotification = (notificationId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  };

  const getSelectedProject = () => {
    return projects.find(p => p.id === selectedProjectId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Contractor Dashboard</h1>
              <p className="mt-1 text-sm text-gray-600">Welcome back, {currentUser.name}</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="relative">
                <button className="p-2 text-gray-400 hover:text-gray-500">
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5-5-5h5v-12" />
                  </svg>
                </button>
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Projects</p>
                <p className="text-2xl font-bold text-gray-900">{projects.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Projects</p>
                <p className="text-2xl font-bold text-gray-900">
                  {projects.filter(p => p.status === 'active').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending Requests</p>
                <p className="text-2xl font-bold text-gray-900">0</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-yellow-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">This Week</p>
                <p className="text-2xl font-bold text-gray-900">
                  {projects.filter(p => {
                    const nextWeek = new Date();
                    nextWeek.setDate(nextWeek.getDate() + 7);
                    return p.nextMilestone && new Date(p.nextMilestone.dueDate) <= nextWeek;
                  }).length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                onClick={() => window.location.reload()}
                className="flex items-center justify-center px-4 py-3 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh Data
              </button>
              <button
                onClick={() => {/* TODO: Add bulk expense upload */}}
                className="flex items-center justify-center px-4 py-3 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                Log Expense
              </button>
              <button
                onClick={() => {/* TODO: Add calendar view */}}
                className="flex items-center justify-center px-4 py-3 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                View Calendar
              </button>
              <button
                onClick={() => {/* TODO: Add reports page */}}
                className="flex items-center justify-center px-4 py-3 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                View Reports
              </button>
            </div>
          </div>
        </div>

        {/* Projects List */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">My Projects</h2>
                <p className="text-sm text-gray-600">
                  {projects.length} {projects.length === 1 ? 'project' : 'projects'} assigned to you
                </p>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={loadProjects}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Refresh
                </button>
              </div>
            </div>
          </div>

          <div className="p-6">
            {projects.length === 0 ? (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No projects</h3>
                <p className="mt-1 text-sm text-gray-500">You don't have any projects assigned yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {projects.map((project) => (
                  <DashboardProjectCard
                    key={project.id}
                    project={project}
                    onViewProject={handleViewProject}
                    onSubmitReport={handleSubmitReport}
                    onRequestPayment={handleRequestPayment}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Modals and Overlays */}
      {showMilestoneReport && getSelectedProject() && (
        <MilestoneReportFormComponent
          projectId={selectedProjectId}
          milestoneId={selectedMilestoneId}
          milestoneTitle={selectedMilestoneTitle}
          onSubmit={handleMilestoneReportSubmit}
          onCancel={() => {
            setShowMilestoneReport(false);
            setSelectedProjectId('');
            setSelectedMilestoneId('');
            setSelectedMilestoneTitle('');
          }}
        />
      )}

      {showExpenseForm && getSelectedProject() && (
        <ExpenseFormComponent
          projectId={selectedProjectId}
          onSubmit={handleExpenseSubmit}
          onCancel={() => {
            setShowExpenseForm(false);
            setSelectedProjectId('');
          }}
        />
      )}

      {showPaymentModal && getSelectedProject() && (
        <PaymentRequestModal
          isOpen={showPaymentModal}
          onClose={() => {
            setShowPaymentModal(false);
            setSelectedProjectId('');
          }}
          onSubmit={handlePaymentRequestSubmit}
          projectId={selectedProjectId}
        />
      )}

      {showMessagingPanel && getSelectedProject() && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="p-4 border-b border-gray-200 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  {getSelectedProject()?.title} - Messages
                </h2>
                <p className="text-sm text-gray-600">
                  Conversation with homeowner
                </p>
              </div>
              <button
                onClick={() => {
                  setShowMessagingPanel(false);
                  setSelectedProjectId('');
                }}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                ×
              </button>
            </div>
            <div className="h-[600px]">
              <MessagingPanel
                projectId={selectedProjectId}
                contractorId={currentUser.id}
                homeownerId={getSelectedProject()?.homeownerId || ''}
              />
            </div>
          </div>
        </div>
      )}

      {/* Notification Toasts */}
      <div className="fixed top-4 right-4 z-50 space-y-2">
        {notifications.slice(0, 3).map((notification) => (
          <NotificationToast
            key={notification.id}
            notification={notification}
            onClose={() => dismissNotification(notification.id)}
          />
        ))}
      </div>
    </div>
  );
};

export default ContractorDashboard;
