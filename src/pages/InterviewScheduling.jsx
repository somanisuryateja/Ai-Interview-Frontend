import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const InterviewScheduling = () => {
  const { token } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  
  // Form state
  const [formData, setFormData] = useState({
    jobRole: '',
    experienceLevel: 'mid-level',
    duration: 60,
    scheduledDate: '',
    scheduledTime: '',
    aiInstructions: ''
  });

  // UI state
  const [step, setStep] = useState(1); // 1: Job Role, 2: Job Descriptions, 3: Schedule, 4: Confirmation
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [jobDescriptions, setJobDescriptions] = useState([]);
  const [selectedJobDescription, setSelectedJobDescription] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [scheduledInterview, setScheduledInterview] = useState(null);

  // Common job roles
  const jobRoles = [
    'Software Developer',
    'Frontend Developer',
    'Backend Developer',
    'Full Stack Developer',
    'DevOps Engineer',
    'Data Scientist',
    'Machine Learning Engineer',
    'Product Manager',
    'UI/UX Designer',
    'QA Engineer',
    'System Administrator',
    'Cloud Engineer',
    'Mobile Developer',
    'Cybersecurity Analyst',
    'Business Analyst'
  ];


  const durations = [
    { value: 30, label: '30 minutes' },
    { value: 60, label: '1 hour' },
    { value: 90, label: '1.5 hours' },
    { value: 120, label: '2 hours' }
  ];

  // Generate job descriptions
  const generateJobDescriptions = async () => {
    if (!formData.jobRole) {
      setError('Please select a job role');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/interviews/generate-job-descriptions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          jobRole: formData.jobRole,
          experienceLevel: formData.experienceLevel
        })
      });

      const data = await response.json();

      if (data.success) {
        setJobDescriptions(data.jobDescriptions);
        setStep(2);
      } else {
        setError(data.message || 'Failed to generate job descriptions');
      }
    } catch (error) {
      setError('Failed to generate job descriptions');
    } finally {
      setLoading(false);
    }
  };

  // Get available time slots
  const getAvailableSlots = async (date) => {
    if (!date) return;

    try {
      const response = await fetch(`${API_URL}/interviews/available-slots/${date}`, {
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
  };

  // Schedule interview
  const scheduleInterview = async () => {
    if (!selectedJobDescription || !formData.scheduledDate || !formData.scheduledTime) {
      setError('Please complete all required fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_URL}/interviews/schedule`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          jobDescription: selectedJobDescription
        })
      });

      const data = await response.json();

      if (data.success) {
        setScheduledInterview(data.interview);
        setStep(4);
      } else {
        setError(data.message || 'Failed to schedule interview');
      }
    } catch (error) {
      setError('Failed to schedule interview');
    } finally {
      setLoading(false);
    }
  };

  // Handle date change
  const handleDateChange = (date) => {
    setFormData(prev => ({ ...prev, scheduledDate: date }));
    getAvailableSlots(date);
  };

  // Render Step 1: Job Role Selection
  const renderJobRoleStep = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Job Role</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {jobRoles.map((role) => (
            <button
              key={role}
              onClick={() => setFormData(prev => ({ ...prev, jobRole: role }))}
              className={`p-3 text-left rounded-lg border transition-colors ${
                formData.jobRole === role
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Experience Level
        </label>
        <select
          value={formData.experienceLevel}
          onChange={(e) => setFormData(prev => ({ ...prev, experienceLevel: e.target.value }))}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="entry-level">Entry Level (0-2 years)</option>
          <option value="mid-level">Mid Level (2-5 years)</option>
          <option value="senior-level">Senior Level (5+ years)</option>
        </select>
      </div>

      <button
        onClick={generateJobDescriptions}
        disabled={!formData.jobRole || loading}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-3 px-6 rounded-lg font-medium transition-colors"
      >
        {loading ? 'Generating Job Descriptions...' : 'Generate Job Descriptions'}
      </button>
    </div>
  );

  // Render Step 2: Job Descriptions
  const renderJobDescriptionsStep = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Choose Job Description</h3>
        <button
          onClick={() => setStep(1)}
          className="text-blue-600 hover:text-blue-700 text-sm font-medium"
        >
          ← Back to Job Role
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <span className="text-blue-600 text-lg">💡</span>
          </div>
          <div className="ml-3">
            <h4 className="text-sm font-medium text-blue-900">Select Your Preferred Job Description</h4>
            <p className="text-sm text-blue-700 mt-1">
              Choose from 3 different job descriptions for your {formData.jobRole} position. 
              Each represents a different company type and will influence the interview questions.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {jobDescriptions.map((job, index) => (
          <div
            key={index}
            className={`p-4 border rounded-lg cursor-pointer transition-colors h-full ${
              selectedJobDescription === JSON.stringify(job)
                ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
            }`}
            onClick={() => setSelectedJobDescription(JSON.stringify(job))}
          >
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-900 text-sm">
                    {job.title || `${formData.jobRole} Position`}
                  </h4>
                  <p className="text-xs text-gray-600 mt-1">{job.company || 'Tech Company'}</p>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  selectedJobDescription === JSON.stringify(job)
                    ? 'border-blue-500 bg-blue-500'
                    : 'border-gray-300'
                }`}>
                  {selectedJobDescription === JSON.stringify(job) && (
                    <div className="w-2 h-2 rounded-full bg-white"></div>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="flex-1 mb-3">
                <p className="text-xs text-gray-700 line-clamp-4">
                  {job.description || 'Job description will be displayed here...'}
                </p>
              </div>

              {/* Requirements */}
              {job.requirements && (
                <div className="mb-3">
                  <p className="text-xs font-medium text-gray-600 mb-1">Key Requirements:</p>
                  <p className="text-xs text-gray-700 line-clamp-2">{job.requirements}</p>
                </div>
              )}

              {/* Benefits */}
              {job.benefits && (
                <div className="mt-auto">
                  <p className="text-xs font-medium text-gray-600 mb-1">Benefits:</p>
                  <p className="text-xs text-gray-700 line-clamp-2">{job.benefits}</p>
                </div>
              )}

              {/* Selection indicator */}
              {selectedJobDescription === JSON.stringify(job) && (
                <div className="mt-3 pt-3 border-t border-blue-200">
                  <div className="flex items-center text-blue-600">
                    <span className="text-sm font-medium">✓ Selected</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={() => setStep(3)}
        disabled={!selectedJobDescription}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-3 px-6 rounded-lg font-medium transition-colors"
      >
        Continue to Scheduling
      </button>
    </div>
  );

  // Render Step 3: Scheduling
  const renderSchedulingStep = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Schedule Your Interview</h3>
        <button
          onClick={() => setStep(2)}
          className="text-blue-600 hover:text-blue-700 text-sm font-medium"
        >
          ← Back to Job Description
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - Date and Time */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Date
            </label>
            <input
              type="date"
              value={formData.scheduledDate}
              onChange={(e) => handleDateChange(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {formData.scheduledDate && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Time
              </label>
              <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                {availableSlots.map((slot) => (
                  <button
                    key={slot}
                    onClick={() => setFormData(prev => ({ ...prev, scheduledTime: slot }))}
                    className={`p-2 text-sm rounded border transition-colors ${
                      formData.scheduledTime === slot
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
              {availableSlots.length === 0 && (
                <p className="text-sm text-gray-500">No available slots for this date</p>
              )}
            </div>
          )}
        </div>

        {/* Right Column - Interview Details */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Duration
            </label>
            <select
              value={formData.duration}
              onChange={(e) => setFormData(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {durations.map((duration) => (
                <option key={duration.value} value={duration.value}>
                  {duration.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Additional Instructions (Optional)
            </label>
            <textarea
              value={formData.aiInstructions}
              onChange={(e) => setFormData(prev => ({ ...prev, aiInstructions: e.target.value }))}
              placeholder="Any specific areas you'd like the AI interviewer to focus on..."
              rows={3}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>
        </div>
      </div>

      <button
        onClick={scheduleInterview}
        disabled={!formData.scheduledDate || !formData.scheduledTime || loading}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-3 px-6 rounded-lg font-medium transition-colors"
      >
        {loading ? 'Scheduling Interview...' : 'Schedule Interview'}
      </button>
    </div>
  );

  // Render Step 4: Confirmation
  const renderConfirmationStep = () => {
    if (!scheduledInterview) return null;

    const jobDesc = JSON.parse(selectedJobDescription);
    const interviewDate = new Date(scheduledInterview.scheduledDate);
    const formattedDate = interviewDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    return (
      <div className="space-y-6">
        <div className="text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">✅</span>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Interview Scheduled Successfully!</h3>
          <p className="text-gray-600">Your mock interview has been scheduled and confirmed.</p>
        </div>

        <div className="bg-white border rounded-lg p-6 space-y-4">
          <h4 className="font-semibold text-gray-900">Interview Details</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600">Job Role</p>
              <p className="font-medium">{formData.jobRole}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Company</p>
              <p className="font-medium">{jobDesc.company || 'Tech Company'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Date</p>
              <p className="font-medium">{formattedDate}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Time</p>
              <p className="font-medium">{scheduledInterview.scheduledTime}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Duration</p>
              <p className="font-medium">{scheduledInterview.durationText}</p>
            </div>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-2">Job Description</p>
            <div className="bg-gray-50 p-3 rounded text-sm">
              {jobDesc.description || 'Job description will be displayed here...'}
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h5 className="font-medium text-blue-900 mb-2">Interview Room</h5>
            <p className="text-sm text-blue-700 mb-3">
              Your interview room ID: <span className="font-mono font-medium">{scheduledInterview.interviewRoomId}</span>
            </p>
            <p className="text-sm text-blue-600">
              You can join the interview room 5 minutes before your scheduled time.
            </p>
          </div>
        </div>

        <div className="flex space-x-4">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-medium transition-colors"
          >
            Go to Dashboard
          </button>
          <button
            onClick={() => {
              setStep(1);
              setFormData({
                jobRole: '',
                experienceLevel: 'mid-level',
                duration: 60,
                scheduledDate: '',
                scheduledTime: '',
                aiInstructions: ''
              });
              setJobDescriptions([]);
              setSelectedJobDescription('');
              setScheduledInterview(null);
            }}
            className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 px-6 rounded-lg font-medium transition-colors"
          >
            Schedule Another
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="p-6">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Schedule Mock Interview
        </h2>
        <p className="text-gray-600">
          Book a personalized mock interview with our AI interviewer to practice and improve your skills.
        </p>
      </div>

      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center justify-center space-x-4">
          {[1, 2, 3, 4].map((stepNumber) => (
            <div key={stepNumber} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step >= stepNumber
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}>
                {stepNumber}
              </div>
              {stepNumber < 4 && (
                <div className={`w-12 h-1 mx-2 ${
                  step > stepNumber ? 'bg-blue-600' : 'bg-gray-200'
                }`} />
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2 text-xs text-gray-600">
          <span>Job Role</span>
          <span>Description</span>
          <span>Schedule</span>
          <span>Confirm</span>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Step Content */}
      <div className="bg-white rounded-xl shadow-md p-6">
        {step === 1 && renderJobRoleStep()}
        {step === 2 && renderJobDescriptionsStep()}
        {step === 3 && renderSchedulingStep()}
        {step === 4 && renderConfirmationStep()}
      </div>
    </div>
  );
};

export default InterviewScheduling;
