import React, { useState, useRef } from 'react';
import { useSelector } from 'react-redux';

const ATSScoreCheck = () => {
  const { token } = useSelector((state) => state.auth);
  const [atsScore, setAtsScore] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [jobDescription, setJobDescription] = useState('');
  const [analysisMode, setAnalysisMode] = useState('general'); // 'general' or 'job-specific'
  const fileInputRef = useRef(null);

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        setError('Please select a PDF file');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        return;
      }
      setUploadedFile(file);
      setError('');
    }
  };

  const uploadAndAnalyzeResume = async () => {
    if (!uploadedFile) {
      setError('Please select a PDF file first');
      return;
    }

    if (analysisMode === 'job-specific' && !jobDescription.trim()) {
      setError('Please enter a job description for job-specific analysis.');
      return;
    }

    setLoading(true);
    setError('');
    setAtsScore(null);

    try {
      const formData = new FormData();
      formData.append('resume', uploadedFile);
      formData.append('analysisMode', analysisMode);
      if (analysisMode === 'job-specific') {
        formData.append('jobDescription', jobDescription);
      }

      const response = await fetch('http://localhost:3000/api/resumes/analyze-ats', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (data.success) {
        setAtsScore({
          score: data.analysis.atsScore,
          feedback: data.analysis.feedback,
          grade: data.analysis.grade,
          strengths: data.analysis.strengths,
          weaknesses: data.analysis.weaknesses,
          recommendations: data.analysis.recommendations,
          analysis: data.analysis,
          analysisMode: data.analysis.analysisMode,
          jobMatch: data.analysis.jobMatch
        });
        // File analyzed successfully
      } else {
        setError(data.message || 'Failed to analyze resume');
      }
    } catch (error) {
      setError('Failed to upload and analyze resume');
    } finally {
      setLoading(false);
      setUploadProgress(0);
    }
  };

  const resetUpload = () => {
    setUploadedFile(null);
    setAtsScore(null);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBgColor = (score) => {
    if (score >= 80) return 'bg-green-100';
    if (score >= 60) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  return (
    <div className="p-6">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          ATS Score Checker
        </h2>
        <p className="text-gray-600">
          Upload your resume PDF to get comprehensive ATS compatibility analysis
        </p>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
          <strong className="font-bold">Error!</strong>
          <span className="block sm:inline"> {error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload Section */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Upload Resume PDF for ATS Analysis</h3>
            <p className="text-sm text-gray-600 mt-1">
              Upload your resume PDF to get comprehensive ATS compatibility analysis
            </p>
          </div>
          
          {/* Analysis Mode Selection */}
          <div className="mb-6">
            <h4 className="text-md font-semibold text-gray-900 mb-3">Analysis Mode</h4>
            <div className="space-y-3">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="analysisMode"
                  value="general"
                  checked={analysisMode === 'general'}
                  onChange={(e) => setAnalysisMode(e.target.value)}
                  className="mr-3"
                />
                <div>
                  <span className="font-medium text-gray-900">General ATS Analysis</span>
                  <p className="text-sm text-gray-600">Standard ATS compatibility check</p>
                </div>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="analysisMode"
                  value="job-specific"
                  checked={analysisMode === 'job-specific'}
                  onChange={(e) => setAnalysisMode(e.target.value)}
                  className="mr-3"
                />
                <div>
                  <span className="font-medium text-gray-900">Job-Specific Analysis</span>
                  <p className="text-sm text-gray-600">Match resume against specific job requirements</p>
                </div>
              </label>
            </div>
          </div>

          {/* Job Description Input */}
          {analysisMode === 'job-specific' && (
            <div className="mb-6">
              <h4 className="text-md font-semibold text-gray-900 mb-3">Job Description</h4>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the job description here to get accurate ATS matching..."
                className="w-full h-32 p-3 border border-gray-300 rounded-md resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <p className="text-xs text-gray-500 mt-2">
                Enter the complete job description for precise ATS matching analysis
              </p>
            </div>
          )}

          {/* Upload Section */}
          <div className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">📤</span>
              </div>
              <h4 className="text-lg font-medium text-gray-900 mb-2">Upload Resume PDF</h4>
              <p className="text-sm text-gray-600 mb-4">
                Upload your resume PDF to get ATS compatibility analysis
              </p>
              
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                onChange={handleFileUpload}
                className="hidden"
              />
              
              <button
                onClick={() => fileInputRef.current?.click()}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Choose PDF File
              </button>
              
              {uploadedFile && (
                <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-md">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <span className="text-green-600 mr-2">📄</span>
                      <span className="text-sm font-medium text-green-800">
                        {uploadedFile.name}
                      </span>
                    </div>
                    <button
                      onClick={resetUpload}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}
              
              {uploadedFile && (
                <div className="mt-4">
                  <button
                    onClick={uploadAndAnalyzeResume}
                    disabled={loading}
                    className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-6 py-2 rounded-md text-sm font-medium"
                  >
                    {loading ? 'Analyzing...' : 'Analyze Resume'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Advanced ATS Score Results */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Advanced ATS Analysis</h3>
            {atsScore?.analysisType && (
              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                {atsScore.analysisType}
              </span>
            )}
          </div>
          {atsScore ? (
            <div className="space-y-6">
              {/* Enhanced Score Display */}
              <div className="text-center">
                <div className={`inline-flex items-center justify-center w-28 h-28 rounded-full ${getScoreBgColor(atsScore.score)} mb-4`}>
                  <span className={`text-4xl font-bold ${getScoreColor(atsScore.score)}`}>
                    {atsScore.score}
                  </span>
                </div>
                <h4 className="text-2xl font-bold text-gray-900 mb-2">
                  ATS Score: {atsScore.score}/100
                </h4>
                <div className={`inline-flex px-4 py-2 rounded-full text-sm font-medium ${
                  atsScore.grade === 'A+' || atsScore.grade === 'A' ? 'bg-green-100 text-green-800' :
                  atsScore.grade === 'B+' || atsScore.grade === 'B' ? 'bg-yellow-100 text-yellow-800' :
                  atsScore.grade === 'C+' || atsScore.grade === 'C' ? 'bg-orange-100 text-orange-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  Grade: {atsScore.grade}
                </div>
                
                {/* Score Breakdown */}
                {atsScore.scoring && (
                  <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
                    <div className="text-center">
                      <div className="font-semibold text-gray-700">Layout</div>
                      <div className="text-blue-600">{atsScore.scoring.layout}/75</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-gray-700">Fonts</div>
                      <div className="text-green-600">{atsScore.scoring.fonts}/55</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-gray-700">Content</div>
                      <div className="text-purple-600">{atsScore.scoring.content}/100</div>
                    </div>
                  </div>
                )}

                {/* Job Match Analysis */}
                {atsScore.analysisMode === 'job-specific' && atsScore.jobMatch && (
                  <div className="mt-6 bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg">
                    <h5 className="font-semibold text-blue-900 mb-3">🎯 Job Match Analysis</h5>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="text-center">
                        <div className="font-semibold text-gray-700">Keyword Match</div>
                        <div className="text-blue-600">{atsScore.jobMatch.keywordMatch}%</div>
                      </div>
                      <div className="text-center">
                        <div className="font-semibold text-gray-700">Skills Match</div>
                        <div className="text-green-600">{atsScore.jobMatch.skillsMatch}%</div>
                      </div>
                      <div className="text-center">
                        <div className="font-semibold text-gray-700">Experience Match</div>
                        <div className="text-purple-600">{atsScore.jobMatch.experienceMatch}%</div>
                      </div>
                      <div className="text-center">
                        <div className="font-semibold text-gray-700">Overall Match</div>
                        <div className="text-orange-600 font-bold">{atsScore.jobMatch.overallMatch}%</div>
                      </div>
                    </div>
                    {atsScore.jobMatch.missingKeywords && atsScore.jobMatch.missingKeywords.length > 0 && (
                      <div className="mt-3">
                        <h6 className="font-semibold text-red-700 mb-2">Missing Keywords:</h6>
                        <div className="text-sm text-red-600">
                          {atsScore.jobMatch.missingKeywords.slice(0, 5).map((keyword, index) => (
                            <span key={index} className="inline-block bg-red-100 text-red-800 px-2 py-1 rounded mr-2 mb-1">
                              {keyword}
                            </span>
                          ))}
                          {atsScore.jobMatch.missingKeywords.length > 5 && (
                            <span className="text-gray-500">+{atsScore.jobMatch.missingKeywords.length - 5} more</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
                {/* AI-Powered Strengths */}
                {atsScore.strengths && atsScore.strengths.length > 0 && (
                  <div className="mt-4">
                    <h5 className="font-semibold text-green-700 mb-2">✅ AI-Identified Strengths:</h5>
                    <div className="text-sm text-green-600">
                      {atsScore.strengths.map((strength, index) => (
                        <div key={index} className="mb-1">• {strength}</div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* AI-Powered Weaknesses */}
                {atsScore.weaknesses && atsScore.weaknesses.length > 0 && (
                  <div className="mt-4">
                    <h5 className="font-semibold text-red-700 mb-2">⚠️ Areas for Improvement:</h5>
                    <div className="text-sm text-red-600">
                      {atsScore.weaknesses.map((weakness, index) => (
                        <div key={index} className="mb-1">• {weakness}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Feedback */}
              {atsScore.feedback && atsScore.feedback.length > 0 && (
                <div>
                  <h5 className="font-semibold text-gray-900 mb-3">Analysis Results:</h5>
                  <div className="space-y-2">
                    {atsScore.feedback.map((item, index) => (
                      <div key={index} className="flex items-center text-sm">
                        <span className="mr-2">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Advanced Analysis Sections */}
              {atsScore.layout && (
                <div className="bg-blue-50 p-4 rounded-lg">
                  <h6 className="font-semibold text-blue-900 mb-3">📐 Layout Analysis</h6>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center">
                      <span className={`mr-2 ${atsScore.layout.hasProperHeaders ? 'text-green-600' : 'text-red-600'}`}>
                        {atsScore.layout.hasProperHeaders ? '✅' : '❌'}
                      </span>
                      <span>Proper Headers</span>
                    </div>
                    <div className="flex items-center">
                      <span className={`mr-2 ${atsScore.layout.consistentFormatting ? 'text-green-600' : 'text-red-600'}`}>
                        {atsScore.layout.consistentFormatting ? '✅' : '❌'}
                      </span>
                      <span>Consistent Formatting</span>
                    </div>
                    <div className="flex items-center">
                      <span className={`mr-2 ${atsScore.layout.noTables ? 'text-green-600' : 'text-red-600'}`}>
                        {atsScore.layout.noTables ? '✅' : '❌'}
                      </span>
                      <span>No Tables</span>
                    </div>
                    <div className="flex items-center">
                      <span className={`mr-2 ${atsScore.layout.noGraphics ? 'text-green-600' : 'text-red-600'}`}>
                        {atsScore.layout.noGraphics ? '✅' : '❌'}
                      </span>
                      <span>No Graphics</span>
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-blue-700">
                    Layout Score: {atsScore.layout.score}/75
                  </div>
                </div>
              )}

              {atsScore.fonts && (
                <div className="bg-green-50 p-4 rounded-lg">
                  <h6 className="font-semibold text-green-900 mb-3">🔤 Font Analysis</h6>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center">
                      <span className={`mr-2 ${atsScore.fonts.usesStandardFonts ? 'text-green-600' : 'text-red-600'}`}>
                        {atsScore.fonts.usesStandardFonts ? '✅' : '❌'}
                      </span>
                      <span>Standard Fonts</span>
                    </div>
                    <div className="flex items-center">
                      <span className={`mr-2 ${atsScore.fonts.consistentFonts ? 'text-green-600' : 'text-red-600'}`}>
                        {atsScore.fonts.consistentFonts ? '✅' : '❌'}
                      </span>
                      <span>Consistent Fonts</span>
                    </div>
                    <div className="flex items-center">
                      <span className={`mr-2 ${atsScore.fonts.appropriateSizing ? 'text-green-600' : 'text-red-600'}`}>
                        {atsScore.fonts.appropriateSizing ? '✅' : '❌'}
                      </span>
                      <span>Appropriate Sizing</span>
                    </div>
                    <div className="flex items-center">
                      <span className={`mr-2 ${atsScore.fonts.noFancyFormatting ? 'text-green-600' : 'text-red-600'}`}>
                        {atsScore.fonts.noFancyFormatting ? '✅' : '❌'}
                      </span>
                      <span>No Fancy Formatting</span>
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-green-700">
                    Font Score: {atsScore.fonts.score}/55
                  </div>
                </div>
              )}

              {atsScore.content && (
                <div className="bg-purple-50 p-4 rounded-lg">
                  <h6 className="font-semibold text-purple-900 mb-3">📝 Content Analysis</h6>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center">
                      <span className={`mr-2 ${atsScore.content.hasProfessionalSummary ? 'text-green-600' : 'text-red-600'}`}>
                        {atsScore.content.hasProfessionalSummary ? '✅' : '❌'}
                      </span>
                      <span>Professional Summary</span>
                    </div>
                    <div className="flex items-center">
                      <span className={`mr-2 ${atsScore.content.hasDetailedExperience ? 'text-green-600' : 'text-red-600'}`}>
                        {atsScore.content.hasDetailedExperience ? '✅' : '❌'}
                      </span>
                      <span>Detailed Experience</span>
                    </div>
                    <div className="flex items-center">
                      <span className={`mr-2 ${atsScore.content.hasRelevantSkills ? 'text-green-600' : 'text-red-600'}`}>
                        {atsScore.content.hasRelevantSkills ? '✅' : '❌'}
                      </span>
                      <span>Relevant Skills</span>
                    </div>
                    <div className="flex items-center">
                      <span className={`mr-2 ${atsScore.content.hasContactInfo ? 'text-green-600' : 'text-red-600'}`}>
                        {atsScore.content.hasContactInfo ? '✅' : '❌'}
                      </span>
                      <span>Contact Info</span>
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-purple-700">
                    Content Score: {atsScore.content.score}/100 | Keywords: {atsScore.content.keywordDensity}
                  </div>
                </div>
              )}

              {/* Detailed Analysis */}
              {atsScore.analysis && (
                <>
                  {/* Sections */}
                  {atsScore.analysis.sections && (
                    <div>
                      <h6 className="font-semibold text-gray-900 mb-2">Resume Sections:</h6>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        {Object.entries(atsScore.analysis.sections).map(([section, present]) => (
                          <div key={section} className="flex items-center">
                            <span className={`mr-2 ${present ? 'text-green-600' : 'text-red-600'}`}>
                              {present ? '✅' : '❌'}
                            </span>
                            <span className="capitalize">{section.replace(/([A-Z])/g, ' $1').trim()}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Keywords */}
                  {atsScore.analysis.keywords && (
                    <div>
                      <h6 className="font-semibold text-gray-900 mb-2">Keywords Found:</h6>
                      <div className="space-y-2 text-sm">
                        {Object.entries(atsScore.analysis.keywords).map(([type, keywords]) => (
                          keywords.length > 0 && (
                            <div key={type}>
                              <span className="font-medium capitalize">{type}: </span>
                              <span className="text-gray-600">{keywords.join(', ')}</span>
                            </div>
                          )
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Contact Info */}
                  {atsScore.analysis.contactInfo && (
                    <div>
                      <h6 className="font-semibold text-gray-900 mb-2">Contact Information:</h6>
                      <div className="space-y-1 text-sm">
                        {Object.entries(atsScore.analysis.contactInfo).map(([type, value]) => (
                          value && (
                            <div key={type}>
                              <span className="font-medium capitalize">{type}: </span>
                              <span className="text-gray-600">{value}</span>
                            </div>
                          )
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Experience */}
                  {atsScore.analysis.experience && atsScore.analysis.experience.length > 0 && (
                    <div>
                      <h6 className="font-semibold text-gray-900 mb-2">Work Experience:</h6>
                      <div className="space-y-2 text-sm">
                        {atsScore.analysis.experience.map((exp, index) => (
                          <div key={index} className="border-l-2 border-blue-200 pl-3">
                            <div className="font-medium">{exp.title}</div>
                            <div className="text-gray-600">{exp.company}</div>
                            <div className="text-gray-500 text-xs">{exp.duration}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Education */}
                  {atsScore.analysis.education && atsScore.analysis.education.length > 0 && (
                    <div>
                      <h6 className="font-semibold text-gray-900 mb-2">Education:</h6>
                      <div className="space-y-2 text-sm">
                        {atsScore.analysis.education.map((edu, index) => (
                          <div key={index} className="border-l-2 border-green-200 pl-3">
                            <div className="font-medium">{edu.degree}</div>
                            <div className="text-gray-600">{edu.institution}</div>
                            <div className="text-gray-500 text-xs">{edu.duration}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Skills */}
                  {atsScore.analysis.skills && atsScore.analysis.skills.length > 0 && (
                    <div>
                      <h6 className="font-semibold text-gray-900 mb-2">Skills:</h6>
                      <div className="flex flex-wrap gap-2">
                        {atsScore.analysis.skills.map((skill, index) => (
                          <span key={index} className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* AI-Powered Recommendations */}
                  {atsScore.recommendations && atsScore.recommendations.length > 0 && (
                    <div className="mt-6">
                      <h6 className="font-semibold text-blue-700 mb-3">🤖 AI Recommendations:</h6>
                      <div className="space-y-2">
                        {atsScore.recommendations.map((recommendation, index) => (
                          <div key={index} className="flex items-start text-sm">
                            <span className="text-blue-600 mr-2 mt-0.5">💡</span>
                            <span className="text-gray-700">{recommendation}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">✨</span>
              </div>
              <p className="text-gray-500">Upload a resume PDF to see ATS analysis.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ATSScoreCheck;