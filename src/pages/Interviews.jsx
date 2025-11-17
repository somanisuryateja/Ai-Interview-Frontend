import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import MyInterviews from './MyInterviews';

const Interviews = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(
    location.pathname === '/interviews/ongoing' ? 'ongoing' : 'upcoming'
  );

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'ongoing') {
      navigate('/interviews/ongoing');
    } else {
      navigate('/interviews');
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Interviews
            </h2>
            <p className="text-gray-600">
              View and manage your scheduled interviews.
            </p>
          </div>
          <Link
            to="/schedule-interview"
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center space-x-2"
          >
            <span>➕</span>
            <span>Schedule Interview</span>
          </Link>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8" aria-label="Tabs">
            <button
              onClick={() => handleTabChange('upcoming')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'upcoming'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              📅 Upcoming
            </button>
            <button
              onClick={() => handleTabChange('ongoing')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'ongoing'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              🔄 Ongoing
            </button>
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'upcoming' && (
          <MyInterviews filter="upcoming" />
        )}
        {activeTab === 'ongoing' && (
          <MyInterviews filter="ongoing" />
        )}
      </div>
    </div>
  );
};

export default Interviews;
