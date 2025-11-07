import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Layout } from '../components/Layout';
import { Interview } from '../types';
import { interviewApi } from '../services/api';
import { Calendar, Clock, Users, Plus, Edit, Trash2, Video } from 'lucide-react';
import { format } from 'date-fns';
import { CreateInterviewModal } from '../components/CreateInterviewModal';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadInterviews();
  }, []);

  const loadInterviews = async () => {
    try {
      const data = await interviewApi.getAll();
      setInterviews(data);
    } catch (error) {
      console.error('Failed to load interviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateInterview = () => {
    setShowCreateModal(false);
    loadInterviews();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-800';
      case 'in_progress':
        return 'bg-green-100 text-green-800';
      case 'completed':
        return 'bg-gray-100 text-gray-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const canJoinInterview = (interview: Interview) => {
    const now = new Date();
    const scheduledTime = new Date(interview.scheduledAt);
    const timeDiff = scheduledTime.getTime() - now.getTime();
    const minutesDiff = timeDiff / (1000 * 60);
    
    return interview.status === 'scheduled' && minutesDiff <= 15 && minutesDiff >= -interview.durationMinutes;
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {user?.role === 'interviewer' ? 'My Interviews' : 'Interview Schedule'}
            </h1>
            <p className="text-gray-600">
              {user?.role === 'interviewer' 
                ? 'Manage and conduct your interviews' 
                : 'View your upcoming and past interviews'
              }
            </p>
          </div>
          {user?.role === 'interviewer' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Interview</span>
            </button>
          )}
        </div>

        {interviews.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No interviews</h3>
            <p className="mt-1 text-sm text-gray-500">
              {user?.role === 'interviewer' 
                ? 'Get started by scheduling your first interview.' 
                : 'No interviews scheduled yet.'
              }
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {interviews.map((interview) => (
              <div key={interview.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 truncate">
                    {interview.title}
                  </h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(interview.status)}`}>
                    {interview.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <Calendar className="w-4 h-4 mr-2" />
                    {format(new Date(interview.scheduledAt), 'MMM dd, yyyy')}
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Clock className="w-4 h-4 mr-2" />
                    {format(new Date(interview.scheduledAt), 'HH:mm')} ({interview.durationMinutes}m)
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Users className="w-4 h-4 mr-2" />
                    {interview.isInterviewer 
                      ? interview.interviewee.name 
                      : interview.interviewer.name
                    }
                  </div>
                </div>

                <div className="flex space-x-2">
                  {canJoinInterview(interview) && (
                    <a
                      href={`/room/${interview.roomToken}`}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded text-sm font-medium text-center flex items-center justify-center"
                    >
                      <Video className="w-4 h-4 mr-1" />
                      Join
                    </a>
                  )}
                  
                  {interview.isInterviewer && interview.status === 'scheduled' && (
                    <>
                      <button className="p-2 text-gray-400 hover:text-blue-600 rounded">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-gray-400 hover:text-red-600 rounded">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreateModal && (
        <CreateInterviewModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={handleCreateInterview}
        />
      )}
    </Layout>
  );
};