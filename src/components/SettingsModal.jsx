import { useState, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { X, Lock, UserPlus, Image, User, Camera, Download, MoreVertical, Trash2, Shield, Edit3, Eye, ChevronDown } from 'lucide-react'
import DashboardLoadingState from './DashboardLoadingState'
import { useTheme } from '../context/ThemeContext'
import {
  RUOM_ROLES,
  inviteUserToRuom,
  getRuomMembers,
  getRuomInvites,
  changeMemberRole,
  removeMember,
  revokeInvite,
  uploadRuomLogo,
} from '../lib/ruomService'

const CLOSE_DURATION = 200

const ROLE_ICONS = { owner: Shield, admin: Shield, editor: Edit3, viewer: Eye }

export default function SettingsModal({
  isOpen,
  onClose,
  userLogo,
  onUserLogoChange,
  hasPassword = false,
  onRuomPasswordChange,
  askForName,
  onAskForNameChange,
  downloadContentAllowed = true,
  onDownloadContentAllowedChange,
  ruomId,
  userId,
  onInviteSuccess,
  onInviteError,
}) {
  const { theme } = useTheme()
  const [passwordEnabled, setPasswordEnabled] = useState(!!hasPassword)
  const [passwordValue, setPasswordValue] = useState('')
  const [inviteUsername, setInviteUsername] = useState('')
  const [inviteRole, setInviteRole] = useState('editor')
  const [inviteLoading, setInviteLoading] = useState(false)
  const [members, setMembers] = useState([])
  const [invites, setInvites] = useState([])
  const [membersLoading, setMembersLoading] = useState(false)
  const [memberMenuOpen, setMemberMenuOpen] = useState(null)
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false)
  const [isClosing, setIsClosing] = useState(false)

  const canManageMembers = true

  const loadMembers = useCallback(async () => {
    if (!ruomId) return
    setMembersLoading(true)
    try {
      const data = await getRuomMembers(ruomId)
      setMembers(data || [])
    } catch {
      setMembers([])
    } finally {
      setMembersLoading(false)
    }
  }, [ruomId])

  const loadInvites = useCallback(async () => {
    if (!ruomId) return
    try {
      const data = await getRuomInvites(ruomId)
      setInvites(data || [])
    } catch {
      setInvites([])
    }
  }, [ruomId])

  useEffect(() => {
    if (isOpen && ruomId) {
      loadMembers()
      loadInvites()
    }
  }, [isOpen, ruomId, loadMembers, loadInvites])

  useEffect(() => {
    if (!memberMenuOpen) return
    const close = () => setMemberMenuOpen(null)
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [memberMenuOpen])

  useEffect(() => {
    if (!roleDropdownOpen) return
    const close = () => setRoleDropdownOpen(false)
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [roleDropdownOpen])

  useEffect(() => {
    if (isOpen) setIsClosing(false)
  }, [isOpen])

  useEffect(() => {
    if (isOpen) {
      setPasswordEnabled(!!hasPassword)
      setPasswordValue('')
    }
  }, [hasPassword, isOpen])

  const handleClose = () => {
    if (isClosing) return
    setIsClosing(true)
    if (!passwordEnabled && hasPassword) {
      onRuomPasswordChange?.('')
    } else if (passwordEnabled && passwordValue.trim()) {
      onRuomPasswordChange?.(passwordValue.trim())
    }
    setTimeout(() => onClose(), CLOSE_DURATION)
  }

  const handlePasswordToggle = (checked) => {
    setPasswordEnabled(checked)
    if (!checked) {
      setPasswordValue('')
      if (hasPassword) onRuomPasswordChange?.('')
    }
  }

  const handleLogoChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !userId) return
    try {
      const url = await uploadRuomLogo(file, ruomId ?? null, userId)
      onUserLogoChange?.(url)
    } catch (err) {
      onInviteError?.(err?.message || 'Logo upload failed')
    }
    e.target.value = ''
  }

  const handleInvite = async () => {
    if (!ruomId || !userId || !inviteUsername.trim()) return
    setInviteLoading(true)
    try {
      const { invite, error } = await inviteUserToRuom(ruomId, userId, inviteUsername.trim(), inviteRole)
      if (error) {
        onInviteError?.(error)
        return
      }
      setInviteUsername('')
      loadInvites()
      loadMembers()
      onInviteSuccess?.()
    } catch (e) {
      onInviteError?.(e.message || 'Failed to invite')
    } finally {
      setInviteLoading(false)
    }
  }

  const handleChangeRole = async (memberUserId, newRole) => {
    if (!ruomId || !userId) return
    setMemberMenuOpen(null)
    const { error } = await changeMemberRole(ruomId, memberUserId, newRole, userId)
    if (error) onInviteError?.(error)
    else loadMembers()
  }

  const handleRemoveMember = async (memberUserId) => {
    if (!ruomId || !userId) return
    setMemberMenuOpen(null)
    const { error } = await removeMember(ruomId, memberUserId, userId)
    if (error) onInviteError?.(error)
    else loadMembers()
  }

  const handleRevokeInvite = async (inviteId) => {
    if (!ruomId || !userId) return
    const { error } = await revokeInvite(inviteId, ruomId, userId)
    if (error) onInviteError?.(error)
    else loadInvites()
  }

  if (!isOpen && !isClosing) return null

  return createPortal(
    <div
      className={`create-space-modal-overlay settings-modal-overlay dashboard-wrapper ${isClosing ? 'modal-overlay-out' : ''}`}
      data-theme={theme}
      style={styles.overlay}
      onClick={handleClose}
    >
      <div
        className={`create-space-modal settings-modal ${isClosing ? 'modal-out' : ''}`}
        style={styles.modal}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="settings-modal-close" style={styles.closeBtn} onClick={handleClose} aria-label="Close">
          <X size={20} />
        </button>
        <h3 style={styles.title}>Settings</h3>

        <div className="settings-modal-section">
          <span style={styles.sectionLabel}>
            <Image size={18} style={{ marginRight: 8 }} />
            Your logo
          </span>
          <label className="settings-modal-logo-zone" style={styles.logoZone}>
            <input type="file" accept="image/*" onChange={handleLogoChange} style={{ display: 'none' }} />
            {userLogo ? (
              <div style={styles.logoRow}>
                <div style={styles.logoImgWrap}>
                  <img src={userLogo} alt="Your logo" style={styles.logoPreview} />
                  <span className="settings-modal-logo-hover-hint" style={styles.logoHoverHint}>
                  <Camera size={28} strokeWidth={2} />
                </span>
                </div>
                <span style={styles.logoDimensions}>150 × 50 px</span>
              </div>
            ) : (
              <div style={styles.logoPlaceholder}>
                <Image size={32} style={{ color: 'var(--dash-text-muted)', marginBottom: 10 }} />
                <span style={styles.placeholderText}>Add logo</span>
                <span style={styles.placeholderHint}>Click or drop image</span>
              </div>
            )}
          </label>
        </div>

        <div className="settings-modal-divider" />

        <div className="settings-modal-section">
          <span style={styles.sectionLabel}>
            <Lock size={18} style={{ marginRight: 8 }} />
            Password protection
          </span>
          <label className="settings-modal-toggle-row">
            <input
              type="checkbox"
              checked={passwordEnabled}
              onChange={(e) => handlePasswordToggle(e.target.checked)}
              className="settings-modal-checkbox"
            />
            <span style={styles.toggleText}>Require password to open</span>
          </label>
          {passwordEnabled && (
            <>
              <p style={styles.passwordHint}>Set a password that will protect your Ruom.</p>
              <input
                type="password"
                placeholder="Enter password"
                value={passwordValue}
                onChange={(e) => setPasswordValue(e.target.value)}
                style={{ ...styles.input, marginTop: 8, marginBottom: 4 }}
                autoComplete="new-password"
              />
              <p style={styles.passwordSecurity}>Secure and fraud-proof.</p>
              <button
                type="button"
                style={styles.savePasswordBtn}
                onClick={() => {
                  if (passwordValue.trim()) onRuomPasswordChange?.(passwordValue.trim())
                }}
              >
                Save password
              </button>
            </>
          )}
        </div>

        <div className="settings-modal-divider" />

        <div className="settings-modal-section">
          <span style={styles.sectionLabel}>
            <User size={18} style={{ marginRight: 8 }} />
            Ask for name
          </span>
          <label className="settings-modal-toggle-row">
            <input
              type="checkbox"
              checked={askForName}
              onChange={(e) => onAskForNameChange?.(e.target.checked)}
              className="settings-modal-checkbox"
            />
            <span style={styles.toggleText}>Ask visitors for their name when they open this Ruom</span>
          </label>
        </div>

        <div className="settings-modal-divider" />

        <div className="settings-modal-section">
          <span style={styles.sectionLabel}>
            <Download size={18} style={{ marginRight: 8 }} />
            Download content
          </span>
          <label className="settings-modal-toggle-row">
            <input
              type="checkbox"
              checked={downloadContentAllowed}
              onChange={(e) => onDownloadContentAllowedChange?.(e.target.checked)}
              className="settings-modal-checkbox"
            />
            <span style={styles.toggleText}>Allow visitors to download content</span>
          </label>
        </div>

        <div className="settings-modal-divider" />

        <div className="settings-modal-section">
          <span style={styles.sectionLabel}>
            <UserPlus size={18} style={{ marginRight: 8 }} />
            Team & access
          </span>
          {!ruomId ? (
            <p style={styles.inviteHint}>Save your Ruom first to invite collaborators.</p>
          ) : (
            <>
              <p style={styles.inviteHint}>Invite by username. Assign roles to control permissions.</p>
              <div style={styles.inviteRow}>
                <input
                  type="text"
                  placeholder="Username"
                  value={inviteUsername}
                  onChange={(e) => setInviteUsername(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleInvite()}
                  style={{ ...styles.input, marginBottom: 0, flex: 1 }}
                />
                <div style={styles.roleDropdownWrap}>
                  <button
                    type="button"
                    style={styles.roleSelect}
                    onClick={(e) => {
                      e.stopPropagation()
                      setRoleDropdownOpen(!roleDropdownOpen)
                    }}
                    title={RUOM_ROLES[inviteRole]?.description}
                    aria-expanded={roleDropdownOpen}
                    aria-haspopup="listbox"
                  >
                    <span style={styles.roleSelectLabel}>
                      {(() => {
                        const Icon = ROLE_ICONS[inviteRole] || User
                        return <Icon size={14} style={{ flexShrink: 0 }} />
                      })()}
                      {RUOM_ROLES[inviteRole]?.label || inviteRole}
                    </span>
                    <ChevronDown size={16} style={{ opacity: 0.7, flexShrink: 0, transform: roleDropdownOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                  </button>
                  {roleDropdownOpen && (
                    <div className="settings-modal-role-dropdown" style={styles.roleDropdown} role="listbox">
                      {['admin', 'editor', 'viewer'].map((r) => {
                        const Icon = ROLE_ICONS[r] || User
                        return (
                          <button
                            key={r}
                            type="button"
                            role="option"
                            aria-selected={inviteRole === r}
                            style={{ ...styles.roleDropdownItem, ...(inviteRole === r ? styles.roleDropdownItemActive : {}) }}
                            onClick={(e) => {
                              e.stopPropagation()
                              setInviteRole(r)
                              setRoleDropdownOpen(false)
                            }}
                          >
                            <span style={styles.roleDropdownItemRow}>
                              <Icon size={16} style={{ flexShrink: 0 }} />
                              <span>{RUOM_ROLES[r]?.label || r}</span>
                            </span>
                            {RUOM_ROLES[r]?.description && (
                              <span style={styles.roleDropdownHint}>{RUOM_ROLES[r].description}</span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="dashboard-btn-primary"
                  style={styles.inviteBtn}
                  disabled={!inviteUsername.trim() || inviteLoading}
                  onClick={handleInvite}
                >
                  {inviteLoading ? '…' : 'Invite'}
                </button>
              </div>
              {invites.length > 0 && (
                <div style={styles.pendingSection}>
                  <span style={styles.pendingLabel}>Pending</span>
                  {invites.map((inv) => (
                    <div key={inv.id} style={styles.pendingRow}>
                      <span style={styles.pendingName}>@{inv.invitee?.username || '?'}</span>
                      <span style={styles.roleBadge}>{RUOM_ROLES[inv.role]?.label || inv.role}</span>
                      <button
                        type="button"
                        style={styles.revokeBtn}
                        onClick={() => handleRevokeInvite(inv.id)}
                        title="Revoke"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div style={styles.membersSection}>
                <span style={styles.membersLabel}>Members</span>
                {membersLoading ? (
                  <DashboardLoadingState type="contacts" compact />
                ) : (
                  <div style={styles.membersList}>
                    {members.map((m) => {
                      const RoleIcon = ROLE_ICONS[m.role] || User
                      const name = m.profiles?.full_name?.trim() || (m.profiles?.username ? `@${m.profiles.username}` : 'Unknown')
                      const isOwner = m.role === 'owner'
                      const canEdit = canManageMembers && !isOwner
                      return (
                        <div key={m.user_id} style={styles.memberRow}>
                          <span style={styles.memberAvatar}>
                            {m.profiles?.avatar_url ? (
                              <img src={m.profiles.avatar_url} alt="" style={styles.memberAvatarImg} />
                            ) : (
                              <span style={styles.memberAvatarText}>{name.charAt(0).toUpperCase()}</span>
                            )}
                          </span>
                          <div style={styles.memberInfo}>
                            <span style={styles.memberName}>{name}</span>
                            <span style={styles.roleBadge}>{RUOM_ROLES[m.role]?.label || m.role}</span>
                          </div>
                          {canEdit && (
                            <div style={styles.memberActions}>
                              <button
                                type="button"
                                style={styles.menuBtn}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setMemberMenuOpen(memberMenuOpen === m.user_id ? null : m.user_id)
                                }}
                                aria-label="Options"
                              >
                                <MoreVertical size={16} />
                              </button>
                              {memberMenuOpen === m.user_id && (
                                <div style={styles.memberMenu}>
                                  {['admin', 'editor', 'viewer'].map((r) => (
                                    <button
                                      key={r}
                                      type="button"
                                      style={styles.menuItem}
                                      onClick={() => handleChangeRole(m.user_id, r)}
                                    >
                                      {RUOM_ROLES[r]?.label}
                                    </button>
                                  ))}
                                  <button
                                    type="button"
                                    style={{ ...styles.menuItem, color: 'var(--dash-error, #dc2626)' }}
                                    onClick={() => handleRemoveMember(m.user_id)}
                                  >
                                    Remove
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div style={styles.actions}>
          <button type="button" className="settings-modal-done dashboard-btn-primary" style={styles.doneBtn} onClick={handleClose}>
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    backdropFilter: 'blur(4px)',
    WebkitBackdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: 24,
  },
  modal: {
    position: 'relative',
    width: '100%',
    maxWidth: 460,
    maxHeight: '90vh',
    overflowY: 'auto',
    padding: '2rem 2rem 2.25rem',
    backgroundColor: 'var(--dash-card)',
    borderRadius: 18,
    boxShadow: '0 32px 64px rgba(0, 0, 0, 0.14), 0 0 0 1px rgba(0, 0, 0, 0.04)',
    isolation: 'isolate',
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
    border: 'none',
    background: 'none',
    color: 'var(--dash-text-muted)',
    cursor: 'pointer',
    borderRadius: 10,
    transition: 'color 0.15s, background-color 0.15s',
  },
  title: {
    fontSize: '1.35rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    margin: '0 0 1.5rem 0',
    letterSpacing: '-0.02em',
  },
  sectionLabel: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '0.9rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    marginBottom: '0.75rem',
  },
  logoZone: {
    display: 'block',
    cursor: 'pointer',
    borderRadius: 14,
    border: '2px dashed var(--dash-border)',
    backgroundColor: 'var(--dash-bg)',
    transition: 'border-color 0.2s, background-color 0.2s',
    overflow: 'hidden',
  },
  logoRow: {
    display: 'inline-flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 6,
    padding: '1rem',
  },
  logoImgWrap: {
    position: 'relative',
    display: 'block',
  },
  logoPreview: {
    width: 150,
    height: 50,
    objectFit: 'cover',
    borderRadius: 10,
    display: 'block',
  },
  logoHoverHint: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.85rem',
    fontWeight: 500,
    color: '#fff',
    backgroundColor: '#000',
    opacity: 0,
    transition: 'opacity 0.2s',
    borderRadius: 10,
    pointerEvents: 'none',
  },
  logoDimensions: {
    fontSize: '0.7rem',
    color: 'var(--dash-text-muted)',
    fontVariantNumeric: 'tabular-nums',
  },
  passwordHint: {
    fontSize: '0.8rem',
    color: 'var(--dash-text-muted)',
    margin: '0.5rem 0 0 0',
    lineHeight: 1.4,
  },
  passwordSecurity: {
    fontSize: '0.7rem',
    color: 'var(--dash-text-muted)',
    margin: '0.35rem 0 0 0',
    fontStyle: 'italic',
  },
  savePasswordBtn: {
    marginTop: '0.75rem',
    padding: '0.5rem 1rem',
    fontSize: '0.875rem',
    fontWeight: 500,
    backgroundColor: '#3a86ff',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
  },
  logoPlaceholder: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem 1.5rem',
    minHeight: 100,
  },
  placeholderText: {
    fontSize: '0.95rem',
    fontWeight: 500,
    color: 'var(--dash-text-muted)',
  },
  placeholderHint: {
    fontSize: '0.8rem',
    color: 'var(--dash-text-muted)',
    marginTop: 6,
  },
  toggleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    cursor: 'pointer',
  },
  checkbox: {
    width: 18,
    height: 18,
    accentColor: '#0f172a',
    cursor: 'pointer',
    flexShrink: 0,
  },
  toggleText: {
    fontSize: '0.9rem',
    color: 'var(--dash-text)',
    lineHeight: 1.4,
  },
  inviteHint: {
    fontSize: '0.85rem',
    color: 'var(--dash-text-muted)',
    margin: '0 0 0.75rem 0',
    lineHeight: 1.4,
  },
  inviteRow: {
    display: 'flex',
    gap: '0.5rem',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  roleDropdownWrap: {
    position: 'relative',
    minWidth: 110,
  },
  roleSelect: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.5rem',
    width: '100%',
    padding: '0.6rem 0.85rem',
    marginBottom: 0,
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    fontSize: '0.875rem',
    fontWeight: 500,
    color: 'var(--dash-text)',
    backgroundColor: 'var(--dash-bg)',
    outline: 'none',
    cursor: 'pointer',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    textAlign: 'left',
  },
  roleSelectLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    overflow: 'hidden',
    minWidth: 0,
  },
  roleDropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: 4,
    padding: '0.35rem',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 12,
    boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
    zIndex: 20,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem',
  },
  roleDropdownItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: '0.15rem',
    padding: '0.6rem 0.75rem',
    fontSize: '0.875rem',
    fontWeight: 500,
    color: 'var(--dash-text)',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    textAlign: 'left',
    width: '100%',
    transition: 'background-color 0.15s',
  },
  roleDropdownItemActive: {
    backgroundColor: 'rgba(58, 134, 255, 0.12)',
    color: 'var(--dash-accent)',
  },
  roleDropdownItemRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  roleDropdownHint: {
    fontSize: '0.75rem',
    fontWeight: 400,
    color: 'var(--dash-text-muted)',
    lineHeight: 1.3,
  },
  inviteBtn: {
    padding: '0.5rem 1rem',
    fontSize: '0.875rem',
    fontWeight: 500,
    backgroundColor: 'var(--dash-accent)',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    flexShrink: 0,
  },
  pendingSection: {
    marginBottom: '1rem',
    padding: '0.75rem',
    backgroundColor: 'var(--dash-bg)',
    borderRadius: 10,
    border: '1px solid var(--dash-border)',
  },
  pendingLabel: {
    fontSize: '0.75rem',
    fontWeight: 600,
    color: 'var(--dash-text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    display: 'block',
    marginBottom: '0.5rem',
  },
  pendingRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.4rem 0',
  },
  pendingName: {
    fontSize: '0.9rem',
    color: 'var(--dash-text)',
    flex: 1,
  },
  roleBadge: {
    fontSize: '0.7rem',
    fontWeight: 600,
    padding: '0.2rem 0.5rem',
    borderRadius: 6,
    backgroundColor: 'rgba(58, 134, 255, 0.15)',
    color: 'var(--dash-accent)',
  },
  revokeBtn: {
    padding: 4,
    border: 'none',
    background: 'none',
    color: 'var(--dash-text-muted)',
    cursor: 'pointer',
    borderRadius: 6,
    transition: 'color 0.2s, background-color 0.2s',
  },
  membersSection: {
    marginTop: '0.5rem',
  },
  membersLabel: {
    fontSize: '0.75rem',
    fontWeight: 600,
    color: 'var(--dash-text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    display: 'block',
    marginBottom: '0.5rem',
  },
  membersEmpty: {
    fontSize: '0.9rem',
    color: 'var(--dash-text-muted)',
    margin: 0,
  },
  membersList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
  },
  memberRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.5rem 0.75rem',
    borderRadius: 10,
    backgroundColor: 'var(--dash-bg)',
    border: '1px solid var(--dash-border)',
    position: 'relative',
  },
  memberAvatar: {
    width: 32,
    height: 32,
    borderRadius: '50%',
    backgroundColor: 'var(--dash-accent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    overflow: 'hidden',
  },
  memberAvatarImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  memberAvatarText: {
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#fff',
  },
  memberInfo: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  memberName: {
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--dash-text)',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  memberActions: {
    position: 'relative',
  },
  menuBtn: {
    padding: 4,
    border: 'none',
    background: 'none',
    color: 'var(--dash-text-muted)',
    cursor: 'pointer',
    borderRadius: 6,
    transition: 'color 0.2s',
  },
  memberMenu: {
    position: 'absolute',
    top: '100%',
    right: 0,
    marginTop: 4,
    minWidth: 120,
    padding: '0.35rem',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
    zIndex: 10,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.2rem',
  },
  menuItem: {
    padding: '0.5rem 0.75rem',
    fontSize: '0.85rem',
    fontWeight: 500,
    color: 'var(--dash-text)',
    backgroundColor: 'transparent',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'background-color 0.2s',
  },
  input: {
    width: '100%',
    padding: '0.75rem 1rem',
    marginBottom: '0.75rem',
    border: '1px solid var(--dash-border)',
    borderRadius: 10,
    fontSize: '0.9375rem',
    color: 'var(--dash-text)',
    backgroundColor: 'var(--dash-bg)',
    outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s',
  },
  actions: {
    marginTop: '1.5rem',
    paddingTop: '0.5rem',
  },
  doneBtn: {
    width: '100%',
    padding: '0.875rem 1.25rem',
    backgroundColor: '#3a86ff',
    color: '#fff',
    border: 'none',
    borderRadius: 12,
    cursor: 'pointer',
    fontSize: '0.9375rem',
    fontWeight: 600,
    transition: 'background-color 0.2s',
  },
}
