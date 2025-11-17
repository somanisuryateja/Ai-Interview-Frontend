import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const MyInterviews = ({ filter = 'upcoming' }) => {
  const navigate = useNavigate();
  const { token } = useSelector((state) => state.auth);
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingInterview, setEditingInterview] = useState(null);
  const [editFormData, setEditFormData] = useState({
    scheduledDate: '',
    scheduledTime: '',
    duration: 60,
    aiInstructions: ''
  });
  const [showDeleteModal, setShowDeleteModal] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);

  useEffect(() => {
    fetchInterviews();
  }, []);

  const fetchInterviews = async () => {
    try {
      const response = await fetch(`${API_URL}/interviews/my-interviews`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (data.success) {
        console.log('Fetched interviews:', data.interviews);
        setInterviews(data.interviews);
      } else {
        setError(data.message || 'Failed to fetch interviews');
      }
    } catch (error) {
      setError('Failed to fetch interviews');
    } finally {
      setLoading(false);
    }
  };

  const cancelInterview = async (interviewId) => {
    if (!window.confirm('Are you sure you want to cancel this interview?')) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/interviews/${interviewId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (data.success) {
        setInterviews(prev => prev.filter(interview => interview._id !== interviewId));
      } else {
        setError(data.message || 'Failed to cancel interview');
      }
    } catch (error) {
      setError('Failed to cancel interview');
    }
  };

  const deleteInterview = async (interviewId) => {
    try {
      const response = await fetch(`${API_URL}/interviews/${interviewId}/delete`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (data.success) {
        setInterviews(prev => prev.filter(interview => interview._id !== interviewId));
        setShowDeleteModal(null);
      } else {
        setError(data.message || 'Failed to delete interview');
      }
    } catch (error) {
      setError('Failed to delete interview');
    }
  };

  const handleEditClick = async (interview) => {
    const scheduledDate = new Date(interview.scheduledDate).toISOString().split('T')[0];
    setEditFormData({
      scheduledDate,
      scheduledTime: interview.scheduledTime,
      duration: interview.duration || 60,
      aiInstructions: interview.aiInstructions || ''
    });
    setEditingInterview(interview);
    
    // Fetch available slots for the scheduled date (exclude current interview)
    if (scheduledDate) {
      try {
        const response = await fetch(`${API_URL}/interviews/available-slots/${scheduledDate}?excludeInterviewId=${interview._id}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await response.json();
        if (data.success) {
          // Include the current scheduled time in available slots
          const slots = [...data.availableSlots];
          if (!slots.includes(interview.scheduledTime)) {
            slots.push(interview.scheduledTime);
            slots.sort();
          }
          setAvailableSlots(slots);
        }
      } catch (error) {
        console.error('Failed to get available slots:', error);
      }
    }
  };

  const handleEditDateChange = async (date) => {
    setEditFormData(prev => ({ ...prev, scheduledDate: date, scheduledTime: '' }));
    if (date && editingInterview) {
      try {
        const response = await fetch(`${API_URL}/interviews/available-slots/${date}?excludeInterviewId=${editingInterview._id}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await response.json();
        if (data.success) {
          setAvailableSlots(data.availableSlots);
        }
      } catch (error) {
        console.error('Failed to get available slots:', error);
      }
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingInterview) return;

    try {
      const response = await fetch(`${API_URL}/interviews/${editingInterview._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editFormData)
      });

      const data = await response.json();

      if (data.success) {
        // Refresh interviews
        await fetchInterviews();
        setEditingInterview(null);
        setEditFormData({
          scheduledDate: '',
          scheduledTime: '',
          duration: 60,
          aiInstructions: ''
        });
      } else {
        setError(data.message || 'Failed to update interview');
      }
    } catch (error) {
      setError('Failed to update interview');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-800';
      case 'in-progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'no-show':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'scheduled':
        return '📅';
      case 'in-progress':
        return '🔄';
      case 'completed':
        return '✅';
      case 'cancelled':
        return '❌';
      case 'no-show':
        return '⏰';
      default:
        return '❓';
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getInterviewDateTime = (interview) => {
    try {
      // Handle both Date objects and date strings from MongoDB
      let scheduledDate;
      if (interview.scheduledDate instanceof Date) {
        scheduledDate = new Date(interview.scheduledDate);
      } else if (typeof interview.scheduledDate === 'string') {
        // If it's a date string, parse it
        scheduledDate = new Date(interview.scheduledDate);
        if (isNaN(scheduledDate.getTime())) {
          console.error('Invalid scheduledDate:', interview.scheduledDate);
          return null;
        }
      } else {
        console.error('Unexpected scheduledDate type:', typeof interview.scheduledDate, interview.scheduledDate);
        return null;
      }
      
      // Parse the time string (format: "HH:MM" or "HH:MM:SS")
      if (!interview.scheduledTime || typeof interview.scheduledTime !== 'string') {
        console.error('Invalid scheduledTime:', interview.scheduledTime);
        return null;
      }
      
      const timeParts = interview.scheduledTime.split(':');
      const hours = parseInt(timeParts[0], 10);
      const minutes = parseInt(timeParts[1] || '0', 10);
      
      if (isNaN(hours) || isNaN(minutes)) {
        console.error('Invalid time format:', interview.scheduledTime);
        return null;
      }
      
      // Create a new date with the scheduled date and time, ensuring we use local time
      const interviewDateTime = new Date(scheduledDate);
      interviewDateTime.setHours(hours, minutes, 0, 0);
      
      return interviewDateTime;
    } catch (error) {
      console.error('Error parsing interview date/time:', error, interview);
      return null;
    }
  };

  const isCurrentlyOngoing = (interview) => {
    const interviewDateTime = getInterviewDateTime(interview);
    if (!interviewDateTime) return false;
    
    const now = new Date();
    const durationMinutes = interview.duration || 60; // Default 60 minutes
    const interviewEndTime = new Date(interviewDateTime.getTime() + durationMinutes * 60 * 1000);
    
    // Interview is ongoing if current time is between start and end time
    return now >= interviewDateTime && now <= interviewEndTime;
  };

  const isUpcoming = (interview) => {
    // Don't show if it's cancelled or no-show
    if (interview.status === 'cancelled' || interview.status === 'no-show') {
      return false;
    }
    
    const interviewDateTime = getInterviewDateTime(interview);
    if (!interviewDateTime) return false;
    
    // If it's currently ongoing, don't show in upcoming
    if (isCurrentlyOngoing(interview)) {
      return false;
    }
    
    const now = new Date();
    
    // Show if it's scheduled for the future and status is scheduled or in-progress
    return interviewDateTime > now && (interview.status === 'scheduled' || interview.status === 'in-progress');
  };

  const isOngoing = (interview) => {
    // Show if status is explicitly in-progress OR if current time is within the interview window
    return interview.status === 'in-progress' || isCurrentlyOngoing(interview);
  };

  const getFilteredInterviews = () => {
    if (filter === 'ongoing') {
      return interviews.filter(isOngoing);
    }
    return interviews.filter(isUpcoming);
  };

  const canJoinInterview = (interview) => {
    const interviewDateTime = getInterviewDateTime(interview);
    if (!interviewDateTime) return false;
    
    const now = new Date();
    const fiveMinutesBefore = new Date(interviewDateTime.getTime() - 5 * 60 * 1000);
    const durationMinutes = interview.duration || 60;
    const interviewEndTime = new Date(interviewDateTime.getTime() + durationMinutes * 60 * 1000);
    // Can join 5 minutes before or during the interview
    return (now >= fiveMinutesBefore && now <= interviewEndTime) && 
           (interview.status === 'scheduled' || interview.status === 'in-progress');
  };

  // Debug logging - MUST be called before any conditional returns to follow Rules of Hooks
  useEffect(() => {
    if (!loading && interviews.length > 0) {
      console.log('All interviews:', interviews);
      console.log('Filter:', filter);
      const filtered = filter === 'ongoing' 
        ? interviews.filter(isOngoing) 
        : interviews.filter(isUpcoming);
      console.log('Filtered interviews:', filtered);
      interviews.forEach(interview => {
        const dt = getInterviewDateTime(interview);
        console.log(`Interview ${interview._id}:`, {
          scheduledDate: interview.scheduledDate,
          scheduledTime: interview.scheduledTime,
          calculatedDateTime: dt,
          isUpcoming: isUpcoming(interview),
          isOngoing: isOngoing(interview),
          isCurrentlyOngoing: isCurrentlyOngoing(interview),
          status: interview.status
        });
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interviews.length, filter, loading]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const filteredInterviews = getFilteredInterviews();

  return (
    <div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {filteredInterviews.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-8">
          <div className="text-center">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="text-4xl">{filter === 'ongoing' ? '🔄' : '📅'}</span>
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              {filter === 'ongoing' ? 'No Ongoing Interviews' : 'No Upcoming Interviews'}
            </h3>
            <p className="text-gray-600 mb-6">
              {filter === 'ongoing' 
                ? 'You don\'t have any interviews in progress at the moment.'
                : 'You haven\'t scheduled any upcoming interviews. Schedule your first interview to start practicing!'}
            </p>
            {filter === 'upcoming' && (
              <Link
                to="/schedule-interview"
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
              >
                Schedule Your First Interview
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Interviews List */}
          {filteredInterviews.length > 0 && (
            <div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {filteredInterviews.map((interview) => (
                  <div key={interview._id} className="bg-white rounded-xl shadow-md p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h4 className="font-semibold text-gray-900">{interview.jobRole}</h4>
                        <p className="text-sm text-gray-600">{formatDate(interview.scheduledDate)}</p>
                        <p className="text-sm text-gray-600">{interview.scheduledTime}</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(interview.status)}`}>
                          {getStatusIcon(interview.status)} {interview.status}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 mb-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Duration:</span>
                        <span className="font-medium">{interview.durationText}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Room ID:</span>
                        <span className="font-mono text-xs">{interview.interviewRoomId}</span>
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3 mb-4">
                      <p className="text-sm text-gray-700 line-clamp-3">
                        {interview.jobDescription}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {canJoinInterview(interview) && (
                        <button
                          onClick={() => navigate(`/interview/${interview._id}`)}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors"
                        >
                          Join Interview
                        </button>
                      )}
                      {interview.status === 'scheduled' && (
                        <>
                          <button
                            onClick={() => handleEditClick(interview)}
                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => setShowDeleteModal(interview._id)}
                            className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors"
                          >
                            🗑️ Delete
                          </button>
                          <button
                            onClick={() => cancelInterview(interview._id)}
                            className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {interview.status !== 'scheduled' && (
                        <button
                          onClick={() => setShowDeleteModal(interview._id)}
                          className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors"
                        >
                          🗑️ Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Edit Interview Modal */}
      {editingInterview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Edit Interview</h3>
              <button
                onClick={() => {
                  setEditingInterview(null);
                  setEditFormData({
                    scheduledDate: '',
                    scheduledTime: '',
                    duration: 60,
                    aiInstructions: ''
                  });
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Scheduled Date
                </label>
                <input
                  type="date"
                  value={editFormData.scheduledDate}
                  onChange={(e) => handleEditDateChange(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {editFormData.scheduledDate && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Scheduled Time
                  </label>
                  <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                    {availableSlots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setEditFormData(prev => ({ ...prev, scheduledTime: slot }))}
                        className={`p-2 text-sm rounded border transition-colors ${
                          editFormData.scheduledTime === slot
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                  {availableSlots.length === 0 && (
                    <p className="text-sm text-gray-500 mt-2">No available slots for this date</p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Duration (minutes)
                </label>
                <select
                  value={editFormData.duration}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value={30}>30 minutes</option>
                  <option value={60}>1 hour</option>
                  <option value={90}>1.5 hours</option>
                  <option value={120}>2 hours</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Instructions (Optional)
                </label>
                <textarea
                  value={editFormData.aiInstructions}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, aiInstructions: e.target.value }))}
                  rows={3}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                  placeholder="Any specific areas you'd like the AI interviewer to focus on..."
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingInterview(null);
                    setEditFormData({
                      scheduledDate: '',
                      scheduledTime: '',
                      duration: 60,
                      aiInstructions: ''
                    });
                  }}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-md w-full mx-4">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🗑️</span>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Delete Interview</h3>
              <p className="text-gray-600 mb-6">
                Are you sure you want to permanently delete this interview? This action cannot be undone.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => deleteInterview(showDeleteModal)}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                >
                  Delete
                </button>
                <button
                  onClick={() => setShowDeleteModal(null)}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 px-4 rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyInterviews;
