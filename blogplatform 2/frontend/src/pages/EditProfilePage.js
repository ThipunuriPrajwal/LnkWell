import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { userAPI, authAPI } from '../api';
import { useAuth } from '../context/AuthContext';
import './EditProfilePage.css';

export default function EditProfilePage() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const apiBase = 'http://localhost:5000';

  const [form, setForm] = useState({
    username: user?.username || '',
    bio: user?.bio || '',
    website: user?.website || '',
    twitter: user?.social?.twitter || '',
    github: user?.social?.github || '',
    linkedin: user?.social?.linkedin || '',
  });
  const [avatar, setAvatar] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(
    user?.avatar ? `${apiBase}${user.avatar}` : null
  );
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [tab, setTab] = useState('profile');

  const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleAvatar = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatar(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const fd = new FormData();
      fd.append('username', form.username);
      fd.append('bio', form.bio);
      fd.append('website', form.website);
      fd.append('social[twitter]', form.twitter);
      fd.append('social[github]', form.github);
      fd.append('social[linkedin]', form.linkedin);
      if (avatar) fd.append('avatar', avatar);

      const res = await userAPI.updateProfile(fd);
      updateUser(res.data.user);
      toast.success('Profile updated!');
      navigate(`/profile/${res.data.user.username}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('Passwords do not match'); return;
    }
    if (pwForm.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters'); return;
    }
    setSavingPw(true);
    try {
      await authAPI.updatePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword
      });
      toast.success('Password updated!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update password');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="edit-profile-page">
      <div className="container">
        <div className="page-header">
          <h1>⚙️ Edit Profile</h1>
        </div>

        <div className="edit-profile-layout">
          {/* Tabs */}
          <div className="edit-tabs">
            <button className={`edit-tab ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>
              👤 Profile
            </button>
            <button className={`edit-tab ${tab === 'password' ? 'active' : ''}`} onClick={() => setTab('password')}>
              🔒 Password
            </button>
          </div>

          {/* Profile Tab */}
          {tab === 'profile' && (
            <form className="edit-form" onSubmit={handleSaveProfile}>
              <div className="avatar-section">
                <div className="avatar-preview-wrap">
                  {avatarPreview
                    ? <img src={avatarPreview} alt="Avatar" className="avatar-preview" />
                    : <div className="avatar-preview-fallback">{user?.username?.[0]?.toUpperCase()}</div>
                  }
                </div>
                <label className="upload-btn">
                  📷 Change Avatar
                  <input type="file" accept="image/*" onChange={handleAvatar} style={{ display: 'none' }} />
                </label>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Username</label>
                  <input type="text" name="username" className="form-input" value={form.username} onChange={handleChange} required />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Bio</label>
                <textarea name="bio" className="form-input" rows={3} value={form.bio} onChange={handleChange} placeholder="Tell readers about yourself..." />
              </div>

              <div className="form-group">
                <label className="form-label">Website</label>
                <input type="url" name="website" className="form-input" value={form.website} onChange={handleChange} placeholder="https://yourwebsite.com" />
              </div>

              <div className="section-divider">Social Links</div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">🐦 Twitter Username</label>
                  <input type="text" name="twitter" className="form-input" value={form.twitter} onChange={handleChange} placeholder="yourhandle" />
                </div>
                <div className="form-group">
                  <label className="form-label">💻 GitHub Username</label>
                  <input type="text" name="github" className="form-input" value={form.github} onChange={handleChange} placeholder="yourusername" />
                </div>
              </div>

              <div className="form-actions-row">
                <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                  {savingProfile ? 'Saving...' : '✓ Save Changes'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Password Tab */}
          {tab === 'password' && (
            <form className="edit-form" onSubmit={handleChangePassword}>
              <div className="form-group">
                <label className="form-label">Current Password</label>
                <input
                  type="password" className="form-input"
                  value={pwForm.currentPassword}
                  onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input
                  type="password" className="form-input"
                  value={pwForm.newPassword}
                  onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))}
                  required minLength={6}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <input
                  type="password" className="form-input"
                  value={pwForm.confirmPassword}
                  onChange={e => setPwForm(f => ({ ...f, confirmPassword: e.target.value }))}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={savingPw}>
                {savingPw ? 'Updating...' : '🔒 Update Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
