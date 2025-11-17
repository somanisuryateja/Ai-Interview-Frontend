import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

const MyResumes = () => {
  const { token } = useSelector((state) => state.auth);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchResumes();
  }, []);

  const fetchResumes = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/resumes/my-resumes', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (data.success) {
        setResumes(data.resumes);
      } else {
        setError(data.message || 'Failed to fetch resumes');
      }
    } catch (error) {
      setError('Failed to fetch resumes');
    } finally {
      setLoading(false);
    }
  };

  const deleteResume = async (resumeId) => {
    if (!window.confirm('Are you sure you want to delete this resume?')) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:3000/api/resumes/${resumeId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (data.success) {
        setResumes(prev => prev.filter(resume => resume._id !== resumeId));
      } else {
        setError(data.message || 'Failed to delete resume');
      }
    } catch (error) {
      setError('Failed to delete resume');
    }
  };

  const setAsDefault = async (resumeId) => {
    try {
      const response = await fetch(`http://localhost:3000/api/resumes/${resumeId}/set-default`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (data.success) {
        // Update the resumes list to reflect the new default
        setResumes(prev => prev.map(resume => ({
          ...resume,
          isDefault: resume._id === resumeId
        })));
      } else {
        setError(data.message || 'Failed to set as default');
      }
    } catch (error) {
      setError('Failed to set as default');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            My Resumes
          </h2>
          <p className="text-gray-600">
            Manage your saved resumes and track your progress.
          </p>
        </div>
        <Link
          to="/resume/editor"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
        >
          Create New Resume
        </Link>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6" role="alert">
          <strong className="font-bold">Error!</strong>
          <span className="block sm:inline"> {error}</span>
        </div>
      )}

      {resumes.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-12 text-center">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl">📄</span>
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-4">No Resumes Yet</h3>
          <p className="text-gray-600 mb-6">
            Create your first professional resume to get started with your job search.
          </p>
          <Link
            to="/resume/editor"
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-md font-medium"
          >
            Create Your First Resume
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {resumes.map((resume) => (
            <div key={resume._id} className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    {resume.name}
                  </h3>
                  <p className="text-sm text-gray-600 mb-2">
                    {resume.jobTitle || 'No job title specified'}
                  </p>
                  <p className="text-xs text-gray-500">
                    Last modified: {formatDate(resume.lastModified)}
                  </p>
                </div>
                {resume.isDefault && (
                  <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                    Default
                  </span>
                )}
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Email:</span>
                  <span className="font-medium">{resume.email}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Phone:</span>
                  <span className="font-medium">{resume.phone || 'Not provided'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Experience:</span>
                  <span className="font-medium">{resume.workExperience?.length || 0} entries</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Education:</span>
                  <span className="font-medium">{resume.education?.length || 0} entries</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Skills:</span>
                  <span className="font-medium">{resume.skills?.length || 0} skills</span>
                </div>
              </div>

              <div className="flex space-x-2">
                <Link
                  to="/resume/editor"
                  state={{ resumeId: resume._id }}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-md text-sm font-medium text-center"
                >
                  Edit
                </Link>
                <button
                  onClick={() => setAsDefault(resume._id)}
                  disabled={resume.isDefault}
                  className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-3 py-2 rounded-md text-sm font-medium"
                >
                  {resume.isDefault ? 'Default' : 'Set Default'}
                </button>
                <button
                  onClick={() => deleteResume(resume._id)}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-md text-sm font-medium"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyResumes;
