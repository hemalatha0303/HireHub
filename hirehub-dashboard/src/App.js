import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import axios from 'axios';
import './App.css';

const App = () => {
  const [jobs, setJobs] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [sortType, setSortType] = useState('Newest');
  const [activeTab, setActiveTab] = useState('registration');
  const [showModal, setShowModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [searchTerm, setSearchTerm] = useState(""); 

  const [formData, setFormData] = useState({ name: '', branch: '', rollno: '', resumeFile: null });

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/jobpostings');
        setJobs(response.data);
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };
    fetchJobs();
  }, []);
  // Inside App.js, update handleApply:
  const handleApply = async (jobId) => {
      if (!formData.name || !formData.resumeFile) {
          alert("Please fill name and choose a file.");
          return;
      }

      const data = new FormData();
      data.append('name', formData.name);
      data.append('branch', formData.branch);
      data.append('rollno', formData.rollno);
      data.append('resume', formData.resumeFile);

      try {
          // Explicitly use port 5000 for the backend call
          const response = await axios.post(`http://localhost:5000/api/apply/${jobId}`, data);

          if (response.data.success) {
              // Update UI state so the submitted count reflects immediately
              setJobs(prevJobs => prevJobs.map(job => {
                  if (job._id === jobId) {
                      return {
                          ...job,
                          stats: { ...job.stats, submitted: (job.stats.submitted || 0) + 1 },
                          students: [...(job.students || []), response.data.student]
                      };
                  }
                  return job;
              }));
              
              setSearchTerm(""); 
              setShowModal(false);
              setFormData({ name: '', branch: '', rollno: '', resumeFile: null });
              alert('Application Submitted successfully!');
          }
      } catch (error) {
          console.error("Connection Error:", error.response ? error.response.data : error.message);
          alert("Submission failed. Ensure the backend server is running on port 5000.");
      }
  };
  const formatDate = (isoStr) => new Date(isoStr).toLocaleDateString('en-GB');

  return (
    <div className="container">
      <header className="header">
        <div className="logo">HireHub</div>
        <div className="sort-box">
          <label className="sort-label">Sort By: </label>
          <select className="sort-select" value={sortType} onChange={(e) => setSortType(e.target.value)}>
            <option value="Newest">Posted On (Newest)</option>
            <option value="Oldest">Posted On (Oldest)</option>
            <option value="A-Z">Details (A-Z)</option>
            <option value="Z-A">Details (Z-A)</option>
          </select>
        </div>
      </header>

      <table className="job-table">
        <thead>
          <tr>
            <th>Posted On</th>
            <th>Eligibility & Stats</th>
            <th>Details</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <React.Fragment key={job._id}>
              <tr className="job-row">
                <td>{formatDate(job.postedOn)}</td>
                <td className="stats-cell">
                  <div><strong>Eligible:</strong> {job.stats.eligible}</div>
                  <div><strong>Viewed:</strong> {job.stats.viewed}</div>
                  <div><strong>Submitted:</strong> {job.stats.submitted}</div>
                </td>
                <td className="job-title-cell">
                  <div className="title-blue">{job.details.title}</div>
                  <div className="tags">{job.details.tags}</div>
                  <div className="cutoff"><strong>Cutoff:</strong> {job.details.cutoff}</div>
                  <button className="expand-btn-bottom" onClick={() => setExpandedId(expandedId === job._id ? null : job._id)}>
                    {expandedId === job._id ? 'Hide Details' : 'Click for Details'} {expandedId === job._id ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                  </button>
                </td>
              </tr>
              
              {expandedId === job._id && (
                <tr>
                  <td colSpan="3" className="details-pane">
                    <div className="details-grid">
                      <div className="sidebar">
                        <div className={`sidebar-tab ${activeTab === 'registration' ? 'active' : ''}`} onClick={() => setActiveTab('registration')}>
                          <div className="tab-title">Registration</div>
                          <div className="tab-sub">Opening: {formatDate(job.hiringInfo.openingDate)}</div>
                          <div className="tab-sub">Closing: {formatDate(job.hiringInfo.closingDate)}</div>
                        </div>
                        
                        <div className={`sidebar-tab ${activeTab === 'updates' ? 'active' : ''}`} onClick={() => setActiveTab('updates')}>
                          Updates <span className="badge">{job.updates.length}</span>
                        </div>
                        
                        <div className={`sidebar-tab ${activeTab === 'team' ? 'active' : ''}`} onClick={() => setActiveTab('team')}>
                          Hiring Team <span className="badge">{job.hiringTeam.length}</span>
                        </div>

                        <div className="sidebar-info-only">
                          <div className="tab-title-dim">Last Site Update</div>
                          <div className="tab-sub">{formatDate(job.lastUpdatedOn)}</div>
                        </div>

                        <button className="submit-btn" onClick={() => { setSelectedJob(job); setShowModal(true); }}>Submit Resume</button>
                      </div>

                      <div className="middle-content">
                        <div className="table-header-row">
                          <h3>Students List</h3>
                          <div className="search-container">
                            <Search size={14} className="search-icon" />
                            <input 
                              type="text" 
                              placeholder="Search Name or Branch..." 
                              className="student-search"
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                            />
                          </div>
                        </div>
                        <table className="inner-table">
                          <thead><tr><th>S.No</th><th>Name</th><th>Branch</th><th>Roll No</th><th>Resume</th></tr></thead>
                          <tbody>
                            {job.students
                              .filter(s => 
                                s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                s.branch.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                (s.rollno && s.rollno.toLowerCase().includes(searchTerm.toLowerCase()))
                              )
                              .map((s, i) => (
                                <tr key={i}>
                                  <td>{i + 1}</td>
                                  <td>{s.name}</td>
                                  <td>{s.branch}</td>
                                  <td>{s.rollno}</td>
                                  <td><a href={s.resumeUrl} className="view-link" target="_blank" rel="noreferrer">View</a></td>
                                </tr>
                              ))}
                            {job.students.length === 0 && <tr><td colSpan="5" className="empty-msg">No submissions yet.</td></tr>}
                          </tbody>
                        </table>
                      </div>

                      <div className="right-panel">
                        {activeTab === 'registration' ? (
                          <div className="jd-content">
                            <h3>Job Description</h3>
                            <p><strong>Job Role:</strong> {job.jobDescription.role}</p>
                            <strong>Required Skills:</strong>
                            <ul>{job.jobDescription.skills.map((s, i) => <li key={i}>{s}</li>)}</ul>
                            <strong>Hiring Process:</strong>
                            <ol>{job.jobDescription.process.map((p, i) => <li key={i}>{p}</li>)}</ol>
                          </div>
                        ) : activeTab === 'updates' ? (
                          <div className="updates-content">
                            <h3>Updates</h3>
                            {job.updates.map((u, i) => (
                              <div key={i} className="update-item">
                                <strong>{formatDate(u.date)}: {u.title}</strong>
                                <p>{u.description}</p>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="team-content">
                             <h3>Hiring Team</h3>
                             {job.hiringTeam.map((t, i) => <div key={i} className="team-member-card">{t.name} - {t.role}</div>)}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </React.Fragment>
          ))}
        </tbody>
      </table>

      {/* MODAL IS NOW PROPERLY INSIDE THE RETURN BLOCK */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h2>Apply for {selectedJob?.details.title}</h2>
            <div className="form-group">
              <label>Full Name:</label>
              <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Branch:</label>
              <input type="text" value={formData.branch} onChange={(e) => setFormData({...formData, branch: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Roll Number:</label>
              <input type="text" value={formData.rollno} onChange={(e) => setFormData({...formData, rollno: e.target.value})} />
            </div>
            <div className="file-upload">
              <label>Upload Resume:</label>
              <input 
                type="file"// This ensures the box empties when state is ''
                onChange={(e) => setFormData({...formData, resumeFile: e.target.files[0]})} 
              />
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="apply-btn" onClick={() => handleApply(selectedJob._id)}>Apply Now</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;