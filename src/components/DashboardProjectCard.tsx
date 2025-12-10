import React from 'react';
import { DashboardProjectCardProps } from '../types';

const DashboardProjectCard: React.FC<DashboardProjectCardProps> = ({
  project,
  onViewProject,
  onSubmitReport,
  onRequestPayment,
}) => {
  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      case 'on-hold':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  };

  const nextMilestoneDue = project.nextMilestone ? formatDate(project.nextMilestone.dueDate) : 'N/A';

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 hover:shadow-lg transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-semibold text-gray-900 mb-2">{project.title}</h3>
          <p className="text-gray-600 text-sm mb-3">{project.description}</p>
        </div>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadgeColor(project.status)}`}>
          {project.status.charAt(0).toUpperCase() + project.status.slice(1)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-sm font-medium text-gray-700">Next Milestone</p>
          <p className="text-sm text-gray-600">{project.nextMilestone?.title || 'No upcoming milestones'}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-gray-700">Due Date</p>
          <p className="text-sm text-gray-600">{nextMilestoneDue}</p>
        </div>
      </div>

      <div className="flex space-x-2">
        <button
          onClick={() => onViewProject(project.id)}
          className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          View Details
        </button>
        {project.status === 'active' && project.nextMilestone && (
          <button
            onClick={() => onSubmitReport(project.id)}
            className="bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 transition-colors text-sm font-medium"
          >
            Submit Report
          </button>
        )}
        {project.status === 'active' && (
          <button
            onClick={() => onRequestPayment(project.id)}
            className="bg-purple-600 text-white py-2 px-4 rounded-md hover:bg-purple-700 transition-colors text-sm font-medium"
          >
            Request Payment
          </button>
        )}
      </div>
    </div>
  );
};

export default DashboardProjectCard;
