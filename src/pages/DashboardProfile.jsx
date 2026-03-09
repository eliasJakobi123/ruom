import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { User, Download, LogOut, Camera, UserPlus, Check, Circle } from 'lucide-react'
import DashboardLoadingState from '../components/DashboardLoadingState'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { useUserSettings, useContacts } from '../lib/hooks'
import { supabase } from '../lib/supabase'
import { uploadAvatar } from '../lib/storageService'

export default function DashboardProfile() {
  const navigate = useNavigate()
  const { theme } = useTheme()
  const { profile, user, signOut, updateProfile } = useAuth()
  const { settings, updateSettings } = useUserSettings()
  const { contacts, loading: contactsLoading, addContact, removeContact } = useContacts()
  const avatarInputRef = useRef(null)
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [avatarError, setAvatarError] = useState(null)
  const [isAddContactOpen, setIsAddContactOpen] = useState(false)
  const [newContactUsername, setNewContactUsername] = useState('')
  const [addContactError, setAddContactError] = useState('')
  const [profileForm, setProfileForm] = useState({ full_name: '', username: '' })
  const [exportLoading, setExportLoading] = useState(false)

  useEffect(() => {
    if (profile) setProfileForm({ full_name: profile.full_name || '', username: profile.username || '' })
  }, [profile])

  const handleProfileChange = (field, value) => {
    setProfileForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleProfileSave = async () => {
    try {
      await updateProfile({ full_name: profileForm.full_name || null })
    } catch (e) {
      console.error(e)
    }
  }

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !user?.id) return
    setAvatarError(null)
    setAvatarFile(file)
    setAvatarUploading(true)
    try {
      const url = await uploadAvatar(file, user.id)
      await updateProfile({ avatar_url: url })
      setAvatarFile(null)
      if (avatarInputRef.current) avatarInputRef.current.value = ''
    } catch (err) {
      setAvatarError(err.message || 'Upload fehlgeschlagen')
    } finally {
      setAvatarUploading(false)
    }
  }

  const formatNameFromUsername = (username) => {
    const value = (username || '').trim().replace(/^@/, '')
    if (!value) return ''
    return value.split(/[._-]/).filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
  }

  const handleOpenAddContact = () => {
    setNewContactUsername('')
    setAddContactError('')
    setIsAddContactOpen(true)
  }

  const handleAddContactSubmit = async (e) => {
    e.preventDefault()
    setAddContactError('')
    if (!newContactUsername.trim()) return
    try {
      await addContact(newContactUsername)
      setIsAddContactOpen(false)
    } catch (err) {
      setAddContactError(err.message || 'Error')
    }
  }

  const handleLogout = () => {
    signOut()
    navigate('/')
  }

  const handleExportData = async () => {
    if (!user?.id) return
    setExportLoading(true)
    try {
      const [profileRes, settingsRes, contactsRes, ruomsRes] = await Promise.all([
        supabase.from('profiles').select('id, username, full_name, avatar_url, created_at, updated_at').eq('id', user.id).single(),
        supabase.from('user_settings').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('contacts').select('id, contact_user_id, display_name, created_at').eq('user_id', user.id).order('created_at', { ascending: false }),
        supabase.from('ruoms').select('id, slug, title, message, created_at, updated_at').eq('owner_id', user.id).order('created_at', { ascending: false }),
      ])
      const exportData = {
        exported_at: new Date().toISOString(),
        email: user.email ?? null,
        profile: profileRes.data ?? null,
        settings: settingsRes.data ?? null,
        contacts: contactsRes.data ?? [],
        my_ruoms: ruomsRes.data ?? [],
      }
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `ruom-export-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      console.error('Export failed:', e)
    } finally {
      setExportLoading(false)
    }
  }

  const displayName = profile?.full_name?.trim() || (profile?.username ? `@${profile.username}` : '') || 'Profile'
  const displayHandle = profile?.username ? `@${profile.username}` : ''
  const displayEmail = user?.email || ''
  const avatarLetters = (displayName || profile?.username || '?').replace(/^@/, '').slice(0, 2).toUpperCase() || '?'

  const hasContact = contacts.length >= 1
  const hasProfilePicture = !!(profile?.avatar_url || avatarFile)
  const hasUsername = !!(profile?.username && !profile.username.startsWith('user_'))
  const hasName = !!(profile?.full_name?.trim())
  const profileCompletionItems = [
    { done: hasContact, label: 'Add at least 1 contact' },
    { done: hasProfilePicture, label: 'Add profile picture' },
    { done: hasUsername, label: 'Set username' },
    { done: hasName, label: 'Add your name' },
  ]
  const profileCompletionDone = profileCompletionItems.filter((i) => i.done).length
  const profileCompletionTotal = profileCompletionItems.length
  const profileCompletionProgress = profileCompletionTotal > 0 ? profileCompletionDone / profileCompletionTotal : 0

  return (
    <>
      <header className="dashboard-header" style={styles.header}>
        <h1 style={styles.title}>
          <User size={24} style={{ marginRight: '0.5rem', color: 'var(--dash-text)' }} />
          Profile
        </h1>
      </header>

      <div style={styles.content}>
        <SectionTitle title="Profile" />
        <div style={styles.card}>
          <div style={styles.profileRow}>
            <label className="dashboard-profile-avatar-wrap" style={styles.avatarWrap} title="Change profile picture">
              <input
                type="file"
                accept="image/*"
                ref={avatarInputRef}
                style={{ ...styles.avatarInput, pointerEvents: 'none' }}
                onChange={handleAvatarChange}
                disabled={avatarUploading}
              />
              <span style={styles.avatar}>
                {avatarUploading ? (
                  <span style={styles.avatarLoadingWrap}>
                    <span className="ruom-loading-spinner" style={styles.avatarSpinner} />
                  </span>
                ) : avatarFile ? (
                  <img src={URL.createObjectURL(avatarFile)} alt="" style={styles.avatarImg} />
                ) : profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="" style={styles.avatarImg} />
                ) : (
                  avatarLetters
                )}
              </span>
              <span className="dashboard-profile-avatar-hint" style={styles.avatarHoverHint}>
                <Camera size={28} strokeWidth={2} />
              </span>
            </label>
            {avatarError && <p style={styles.avatarError}>{avatarError}</p>}
            <div>
              <div style={styles.profileName}>{displayName || 'Profile'}</div>
              <div style={styles.profileHandle}>{displayHandle}</div>
              <div style={styles.profileEmail}>{displayEmail}</div>
            </div>
          </div>
        </div>

        <div style={{ ...styles.card, ...styles.cardSpaced }}>
          <Row
            label="Name"
            input={
              <input
                type="text"
                value={profileForm.full_name}
                onChange={(e) => handleProfileChange('full_name', e.target.value)}
                onBlur={handleProfileSave}
                style={styles.input}
                placeholder="Your name"
              />
            }
          />
          <Row label="Username" input={<input type="text" value={displayHandle} style={{ ...styles.input, opacity: 0.7 }} readOnly placeholder="@username" />} />
          <Row label="Email" input={<input type="email" value={displayEmail} style={{ ...styles.input, opacity: 0.7 }} readOnly />} last />
        </div>

        <div style={{ ...styles.card, ...styles.cardSpaced }}>
          <div style={styles.completionHeader}>
            <span style={styles.completionLabel}>
              {profileCompletionDone} of {profileCompletionTotal} completed
            </span>
            <div style={styles.completionProgressWrap}>
              <div
                style={{
                  ...styles.completionProgressFill,
                  width: `${profileCompletionProgress * 100}%`,
                }}
              />
            </div>
          </div>
          <ul style={styles.completionList}>
            {profileCompletionItems.map((item) => (
              <li key={item.label} style={styles.completionItem}>
                {item.done ? (
                  <Check size={16} style={{ color: 'var(--mastery-check, #22c55e)', flexShrink: 0 }} />
                ) : (
                  <Circle size={16} style={{ color: 'var(--dash-text-muted)', flexShrink: 0 }} />
                )}
                <span style={{ ...styles.completionItemLabel, ...(item.done ? styles.completionItemDone : {}) }}>
                  {item.label}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <SectionTitle title="Contacts" />
        <div style={styles.card}>
          <div style={styles.contactsHeader}>
            <span style={styles.contactsTitle}>Your contacts</span>
            <button type="button" style={styles.addContactBtn} onClick={handleOpenAddContact}>
              <UserPlus size={16} />
              Add contact
            </button>
          </div>
          {contactsLoading ? (
            <DashboardLoadingState type="contacts" compact />
          ) : contacts.length === 0 ? (
            <p style={styles.contactsEmpty}>No contacts yet. Add your first contact.</p>
          ) : (
            <div style={styles.contactsList}>
              {contacts.map((c) => (
                <ContactRow key={c.id} contact={c} onRemove={() => removeContact(c.id)} />
              ))}
            </div>
          )}
        </div>

        <SectionTitle title="Appearance" />
        <div style={styles.card}>
          <Row label="Theme" input={<ThemeToggle settings={settings} updateSettings={updateSettings} />} last />
        </div>

        <SectionTitle title="Notification settings" />
        <div style={styles.card}>
          <SettingsSwitch label="Ruom opened" settingKey="notification_ruom_opened" settings={settings} updateSettings={updateSettings} />
          <SettingsSwitch label="Comment" settingKey="notification_comment" settings={settings} updateSettings={updateSettings} />
          <SettingsSwitch label="Chat" settingKey="notification_chat" settings={settings} updateSettings={updateSettings} />
          <SettingsSwitch label="Invitation" settingKey="notification_invitation" settings={settings} updateSettings={updateSettings} />
          <SettingsSwitch label="Invitation accepted" settingKey="notification_invitation_accepted" settings={settings} updateSettings={updateSettings} last />
        </div>

        <SectionTitle title="Plan" />
        <div style={styles.card}>
          <div style={styles.planRow}>
            <span style={styles.planLabel}>Current:</span>
            <span style={styles.planValue}>Free</span>
          </div>
          <div style={styles.planRow}>
            <span style={styles.planStorage}>2.4GB of 8.25GB used</span>
          </div>
          <div style={styles.progressWrap}>
            <div style={styles.progressBar}>
              <div style={{ ...styles.progressFill, width: '29%' }} />
            </div>
          </div>
          <button type="button" className="dashboard-btn-primary" style={styles.upgradeBtn}>Upgrade to Pro →</button>
        </div>

        <SectionTitle title="Danger zone" />
        <div className="dashboard-profile-danger-zone" style={styles.card}>
          <div style={styles.dangerActions}>
            <button type="button" style={styles.secondaryBtn} onClick={handleExportData} disabled={exportLoading}>
              <Download size={18} />
              {exportLoading ? 'Exporting…' : 'Export data'}
            </button>
            <button type="button" style={styles.logoutBtn} onClick={handleLogout}>
              <LogOut size={18} />
              Sign out
            </button>
            <button type="button" style={styles.dangerBtn}>Delete account</button>
          </div>
        </div>

        {isAddContactOpen && createPortal(
          <div className="add-contact-modal-overlay dashboard-wrapper" data-theme={theme} style={styles.modalOverlay} onClick={() => setIsAddContactOpen(false)}>
            <div className="add-contact-modal page-enter" style={styles.modal} onClick={(e) => e.stopPropagation()}>
              <h3 style={styles.modalTitle}>Add contact</h3>
              <form onSubmit={handleAddContactSubmit}>
                {addContactError && <p style={styles.modalError}>{addContactError}</p>}
                <div style={styles.modalField}>
                  <label style={styles.modalLabel} htmlFor="contact-username">Username</label>
                  <input
                    id="contact-username"
                    type="text"
                    value={newContactUsername}
                    onChange={(e) => setNewContactUsername(e.target.value)}
                    style={styles.modalInput}
                    placeholder="@username"
                    autoFocus
                  />
                </div>
                <div style={styles.modalActions}>
                  <button type="button" style={styles.modalSecondaryBtn} onClick={() => setIsAddContactOpen(false)}>Cancel</button>
                  <button type="submit" className="dashboard-btn-primary" style={styles.modalPrimaryBtn} disabled={!newContactUsername.trim()}>Add</button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

        <footer style={styles.footer}>
          <Link to="/imprint" style={styles.footerLink}>Imprint</Link>
          <span style={styles.footerDot}>·</span>
          <Link to="/privacy" style={styles.footerLink}>Privacy</Link>
          <span style={styles.footerDot}>·</span>
          <Link to="/terms" style={styles.footerLink}>Terms</Link>
        </footer>
      </div>
    </>
  )
}

function SectionTitle({ title }) {
  return <h2 style={styles.sectionTitle}>{title}</h2>
}

function Row({ label, input, last }) {
  return (
    <div className="dashboard-profile-row" style={{ ...styles.row, ...(last ? styles.rowLast : {}) }}>
      <label className="row-label" style={styles.rowLabel}>{label}</label>
      <div style={styles.rowInput}>{input}</div>
    </div>
  )
}

function ThemeToggle({ settings, updateSettings }) {
  const { theme, setTheme } = useTheme()
  const current = settings?.theme || theme || 'light'
  const handleChange = (v) => {
    setTheme(v)
    updateSettings?.({ theme: v })
  }
  return (
    <div style={styles.switchPill}>
      <button type="button" style={{ ...styles.switchOption, ...(current === 'light' ? styles.switchOptionActive : {}) }} onClick={() => handleChange('light')}>Light</button>
      <button type="button" style={{ ...styles.switchOption, ...(current === 'dark' ? styles.switchOptionActive : {}) }} onClick={() => handleChange('dark')}>Dark</button>
    </div>
  )
}

function SettingsSwitch({ label, settingKey, settings, updateSettings, last }) {
  const value = settings?.[settingKey] ?? true
  return (
    <div className="dashboard-profile-row" style={{ ...styles.row, ...(last ? styles.rowLast : {}) }}>
      <label style={styles.rowLabel}>{label}</label>
      <div style={styles.rowInput}>
        <div style={styles.switchPill}>
          <button type="button" style={{ ...styles.switchOption, ...(value ? styles.switchOptionActive : {}) }} onClick={() => updateSettings?.({ [settingKey]: true })}>On</button>
          <button type="button" style={{ ...styles.switchOption, ...(!value ? styles.switchOptionActive : {}) }} onClick={() => updateSettings?.({ [settingKey]: false })}>Off</button>
        </div>
      </div>
    </div>
  )
}

function ContactRow({ contact, onRemove }) {
  const [profile, setProfile] = useState(null)
  useEffect(() => {
    supabase.from('profiles').select('username, full_name').eq('id', contact.contact_user_id).single().then(({ data }) => setProfile(data))
  }, [contact.contact_user_id])
  const name = profile?.full_name?.trim() || (profile?.username ? `@${profile.username}` : contact.display_name) || 'Contact'
  const handle = profile?.username ? `@${profile.username}` : ''
  const avatarLetters = (name || '?').replace(/^@/, '').slice(0, 2).toUpperCase() || '?'
  return (
    <div style={styles.contactItem}>
      <div style={styles.contactAvatar}>
        <span>{avatarLetters}</span>
      </div>
      <div style={styles.contactText}>
        <span style={styles.contactName}>{name}</span>
        <span style={styles.contactHandle}>{handle}</span>
      </div>
      {onRemove && (
        <button type="button" style={styles.contactRemoveBtn} onClick={onRemove} aria-label="Remove contact">
          ×
        </button>
      )}
    </div>
  )
}

const styles = {
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' },
  title: { display: 'flex', alignItems: 'center', fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--dash-text)' },
  content: { flex: 1, maxWidth: 900, marginLeft: 'auto', marginRight: 'auto', width: '100%' },
  sectionTitle: { fontSize: '0.7rem', fontWeight: 600, color: 'var(--dash-text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '1.75rem 0 0.5rem', paddingBottom: '0.35rem' },
  completionHeader: { display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' },
  completionLabel: { fontSize: '0.875rem', fontWeight: 500, color: 'var(--dash-text-muted)', flexShrink: 0 },
  completionProgressWrap: { flex: 1, minWidth: 80, height: 6, backgroundColor: 'var(--dash-bg)', borderRadius: 3, overflow: 'hidden' },
  completionProgressFill: { height: '100%', backgroundColor: 'var(--dash-accent)', borderRadius: 3, transition: 'width 0.3s ease' },
  completionList: { listStyle: 'none', padding: 0, margin: 0 },
  completionItem: { display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.4rem 0', fontSize: '0.9rem', color: 'var(--dash-text-muted)' },
  completionItemLabel: { flex: 1 },
  completionItemDone: { color: 'var(--dash-text)', textDecoration: 'line-through' },
  card: { backgroundColor: 'var(--dash-card)', border: '1px solid var(--dash-border)', borderRadius: 12, padding: '1.5rem 1.75rem' },
  cardSpaced: { marginTop: '1.5rem' },
  profileRow: { display: 'flex', alignItems: 'flex-start', gap: '1.5rem' },
  avatarWrap: { position: 'relative', cursor: 'pointer', flexShrink: 0 },
  avatarInput: { position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' },
  avatar: { position: 'relative', width: 72, height: 72, borderRadius: '50%', backgroundColor: 'var(--dash-accent)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', fontWeight: 600, overflow: 'hidden', letterSpacing: '-0.02em' },
  avatarImg: { width: '100%', height: '100%', objectFit: 'cover' },
  avatarLoadingWrap: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  avatarSpinner: {
    width: 28,
    height: 28,
    border: '3px solid rgba(255,255,255,0.3)',
    borderTopColor: '#fff',
    borderRadius: '50%',
    animation: 'ruomSpin 0.8s linear infinite',
  },
  avatarError: { marginTop: '0.5rem', fontSize: '0.85rem', color: '#dc2626' },
  avatarHoverHint: { position: 'absolute', inset: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#000', color: '#fff', opacity: 0, transition: 'opacity 0.2s', pointerEvents: 'none' },
  profileName: { fontSize: '1.1rem', fontWeight: 600, color: 'var(--dash-text)', marginBottom: '0.2rem' },
  profileHandle: { fontSize: '0.9rem', color: 'var(--dash-text-muted)', marginBottom: '0.2rem' },
  profileEmail: { fontSize: '0.9rem', color: 'var(--dash-text-muted)' },
  row: { display: 'flex', alignItems: 'center', gap: '1.5rem', padding: '0.85rem 0', borderBottom: '1px solid var(--dash-border)' },
  rowLast: { borderBottom: 'none' },
  rowLabel: { flex: '0 0 120px', fontSize: '0.9rem', fontWeight: 500, color: 'var(--dash-text)' },
  rowInput: { flex: 1, minWidth: 0 },
  input: { width: '100%', padding: '0.6rem 0.9rem', border: '1px solid var(--dash-border)', borderRadius: 8, fontSize: '0.9rem', color: 'var(--dash-text)', backgroundColor: 'var(--dash-bg)' },
  switchPill: { display: 'inline-flex', backgroundColor: 'var(--dash-bg)', borderRadius: 10, padding: 4, gap: 2 },
  switchOption: { padding: '0.5rem 1.1rem', border: 'none', borderRadius: 8, fontSize: '0.85rem', fontWeight: 500, color: 'var(--dash-text-muted)', backgroundColor: 'transparent', cursor: 'pointer' },
  switchOptionActive: { backgroundColor: 'var(--dash-card)', color: 'var(--dash-text)' },
  planRow: { marginBottom: '0.4rem' },
  planLabel: { fontSize: '0.9rem', color: 'var(--dash-text-muted)' },
  planValue: { fontSize: '0.9rem', fontWeight: 600, color: 'var(--dash-text)', marginLeft: '0.5rem' },
  planStorage: { fontSize: '0.9rem', color: 'var(--dash-text-muted)' },
  progressWrap: { margin: '0.85rem 0 1.25rem' },
  progressBar: { height: 8, backgroundColor: 'var(--dash-bg)', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: 'var(--dash-accent)', borderRadius: 4 },
  upgradeBtn: { padding: '0.65rem 1.25rem', backgroundColor: 'var(--dash-accent)', color: '#fff', border: 'none', borderRadius: 8, fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer' },
  dangerActions: { display: 'flex', flexDirection: 'column', gap: '0.75rem' },
  secondaryBtn: { display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem 1.25rem', backgroundColor: 'transparent', color: 'var(--dash-text)', border: '1px solid var(--dash-border)', borderRadius: 8, fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer' },
  logoutBtn: { display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem 1.25rem', backgroundColor: 'transparent', color: 'var(--dash-text)', border: '1px solid var(--dash-border)', borderRadius: 8, fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer', textDecoration: 'none' },
  dangerBtn: { padding: '0.65rem 1.25rem', backgroundColor: 'transparent', color: '#f87171', border: '1px solid #f87171', borderRadius: 8, fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer' },
  footer: { marginTop: '2.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--dash-border)', fontSize: '0.8rem', color: 'var(--dash-text-muted)' },
  footerLink: { color: 'var(--dash-text-muted)', textDecoration: 'none' },
  footerDot: { margin: '0 0.5rem' },
  contactsHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' },
  contactsTitle: { fontSize: '0.9rem', fontWeight: 500, color: 'var(--dash-text)' },
  addContactBtn: { display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.8rem', borderRadius: 999, border: '1px solid var(--dash-border)', backgroundColor: 'var(--dash-bg)', fontSize: '0.8rem', fontWeight: 500, color: 'var(--dash-text)', cursor: 'pointer' },
  contactsList: { display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' },
  contactItem: { display: 'flex', alignItems: 'center', gap: '0.75rem', position: 'relative' },
  contactRemoveBtn: { marginLeft: 'auto', width: 28, height: 28, borderRadius: '50%', border: '1px solid var(--dash-border)', backgroundColor: 'transparent', color: 'var(--dash-text-muted)', fontSize: '1.1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 },
  contactAvatar: { width: 40, height: 40, borderRadius: '50%', background: 'linear-gradient(135deg, var(--dash-accent), #6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '0.8rem', fontWeight: 600, flexShrink: 0, letterSpacing: '-0.02em' },
  contactText: { display: 'flex', flexDirection: 'column' },
  contactName: { fontSize: '0.9rem', fontWeight: 500, color: 'var(--dash-text)' },
  contactHandle: { fontSize: '0.8rem', color: 'var(--dash-text-muted)' },
  contactsEmpty: { marginTop: '0.25rem', fontSize: '0.85rem', color: 'var(--dash-text-muted)' },
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    backdropFilter: 'blur(6px)',
    WebkitBackdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    padding: 24,
  },
  modal: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: 'var(--dash-card)',
    borderRadius: 16,
    padding: '1.75rem 2rem',
    boxShadow: '0 24px 64px rgba(0, 0, 0, 0.24), 0 0 0 1px rgba(0, 0, 0, 0.06)',
  },
  modalTitle: { margin: '0 0 1rem 0', fontSize: '1.1rem', fontWeight: 600, color: 'var(--dash-text)' },
  modalError: { color: '#dc2626', fontSize: '0.85rem', marginBottom: '0.5rem' },
  modalField: { marginBottom: '0.85rem' },
  modalLabel: { display: 'block', marginBottom: '0.35rem', fontSize: '0.8rem', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--dash-text-muted)' },
  modalInput: { width: '100%', padding: '0.6rem 0.9rem', borderRadius: 10, border: '1px solid var(--dash-border)', backgroundColor: 'var(--dash-bg)', fontSize: '0.9rem', color: 'var(--dash-text)', outline: 'none' },
  modalActions: { marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' },
  modalSecondaryBtn: { padding: '0.55rem 0.9rem', borderRadius: 999, border: '1px solid var(--dash-border)', backgroundColor: 'transparent', fontSize: '0.85rem', color: 'var(--dash-text-muted)', cursor: 'pointer' },
  modalPrimaryBtn: { padding: '0.55rem 1.1rem', borderRadius: 999, border: 'none', backgroundColor: 'var(--dash-accent)', fontSize: '0.85rem', fontWeight: 600, color: '#fff', cursor: 'pointer' },
}
