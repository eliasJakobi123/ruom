import { useState, useRef, useCallback, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { createRuom, updateRuom, getRuomBySlugForEdit, setRuomPassword, getRuomFileUrl } from '../lib/ruomService'
import { useContacts } from '../lib/hooks'
import { ArrowLeft, FolderPlus, Upload, Settings, Share2, Eye, ImagePlus, X, Palette, AlertCircle, Link as LinkIcon } from 'lucide-react'
import { ThemeProvider, useTheme } from '../context/ThemeContext'
import { ToastProvider, useToast } from '../context/ToastContext'
import InlineEditable from '../components/InlineEditable'
import RuomError from '../components/RuomError'
import RuomLoading from '../components/RuomLoading'
import SpaceCard from '../components/SpaceCard'
import FileItem from '../components/FileItem'
import CreateSpaceModal from '../components/CreateSpaceModal'
import SettingsModal from '../components/SettingsModal'
import ShareRuomModal from '../components/ShareRuomModal'
import VisitorPasswordModal from '../components/VisitorPasswordModal'
import VisitorNameModal from '../components/VisitorNameModal'
import AddLinkModal from '../components/AddLinkModal'
import { storePreviewPasswordHash, verifyPreviewPassword } from '../lib/previewPassword'
import { RUOM_COVER_GRADIENTS, getGradientCss } from '../lib/ruomCoverGradients'

function createFileWithPreview(file) {
  const f = file instanceof globalThis.File ? file : { ...file }
  const isImage = f.type?.toLowerCase().startsWith('image/') || /\.(jpe?g|png|gif|webp|bmp|svg)(\?|$)/i.test(f.name || f.file_name || '')
  if (isImage && !f.preview && !f.url) {
    if (f instanceof globalThis.File) {
      f.preview = URL.createObjectURL(f)
    } else if (f.storage_path) {
      f.preview = getRuomFileUrl(f.storage_path)
    }
  }
  return f
}

function NewRuomContent({ editMode = false }) {
  const { theme } = useTheme()
  const { showToast } = useToast()
  const { user } = useAuth()
  const { slug: slugParam } = useParams()
  const location = useLocation()
  const { contacts } = useContacts()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [spaces, setSpaces] = useState([])
  const [rootFiles, setRootFiles] = useState([])
  const [selectedSpaceId, setSelectedSpaceId] = useState(null)
  const [showSpaceModal, setShowSpaceModal] = useState(false)
  const [editingSpaceId, setEditingSpaceId] = useState(null)
  const [showSettingsModal, setShowSettingsModal] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [userLogo, setUserLogo] = useState(null)
  const [coverGradient, setCoverGradient] = useState(null)
  const [showCoverPicker, setShowCoverPicker] = useState(false)
  const [coverHover, setCoverHover] = useState(false)
  const [logoHover, setLogoHover] = useState(false)
  const [hasPasswordEnabled, setHasPasswordEnabled] = useState(false)
  const passwordRef = useRef('')
  const previewPasswordKeyRef = useRef(null)
  const [askForName, setAskForName] = useState(false)
  const [downloadContentAllowed, setDownloadContentAllowed] = useState(true)
  const [showVisitorPassword, setShowVisitorPassword] = useState(false)
  const [showVisitorName, setShowVisitorName] = useState(false)
  const [overviewJustOpened, setOverviewJustOpened] = useState(false)
  const [isDraggingOver, setIsDraggingOver] = useState(false)
  const [savedSlug, setSavedSlug] = useState(null)
  const [savedRuomId, setSavedRuomId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [showUnsavedModal, setShowUnsavedModal] = useState(false)
  const [isUnsavedModalClosing, setIsUnsavedModalClosing] = useState(false)
  const [editLoading, setEditLoading] = useState(editMode)
  const [editError, setEditError] = useState(null)
  const [filePickerTarget, setFilePickerTarget] = useState(null)
  const [showAddLinkModal, setShowAddLinkModal] = useState(false)
  const [addLinkTarget, setAddLinkTarget] = useState(null)
  const fileInputRef = useRef(null)
  const prevSelectedSpaceIdRef = useRef(null)
  const navigateToRef = useRef(null)

  useEffect(() => {
    const draft = location.state
    const fromPreview = draft && (draft.spaces != null || draft.rootFiles != null || draft.title != null)
    if (fromPreview) {
      setTitle(draft.title ?? '')
      setMessage(draft.message ?? '')
      setUserLogo(draft.userLogo ?? null)
      setCoverGradient(draft.coverGradient ?? null)
      setAskForName(draft.askForName ?? false)
      setDownloadContentAllowed(draft.downloadContentAllowed !== false)
      setSpaces((draft.spaces || []).map((s) => ({
        ...s,
        id: s.id,
        files: (s.files || []).map((f) => createFileWithPreview({ ...f, name: f.name || f.file_name, type: f.type || f.file_type })),
      })))
      setRootFiles((draft.rootFiles || []).map((f) => createFileWithPreview({ ...f, name: f.name || f.file_name, type: f.type || f.file_type })))
      setSavedSlug(draft.savedSlug ?? null)
      setSavedRuomId(draft.savedRuomId ?? null)
      setEditLoading(false)
      setEditError(null)
      return
    }
    if (!editMode || !slugParam || !user?.id) {
      if (editMode && !slugParam) setEditLoading(false)
      return
    }
    setEditLoading(true)
    setEditError(null)
    getRuomBySlugForEdit(slugParam, user.id)
      .then((data) => {
        if (data.error) {
          setEditError(data.error)
          setEditLoading(false)
          return
        }
        setTitle(data.title ?? '')
        setMessage(data.message ?? '')
        setUserLogo(data.userLogo ?? null)
        setCoverGradient(data.coverGradient ?? null)
        setHasPasswordEnabled(!!data.hasPassword)
        setAskForName(!!data.askForName)
        setDownloadContentAllowed(data.downloadContentAllowed !== false)
        setSpaces((data.spaces || []).map((s) => ({
          ...s,
          id: s.id,
          files: (s.files || []).map((f) => createFileWithPreview({ ...f, name: f.name || f.file_name, type: f.type || f.file_type })),
        })))
        setRootFiles((data.rootFiles || []).map((f) => createFileWithPreview({ ...f, name: f.name || f.file_name, type: f.type || f.file_type })))
        setSavedSlug(data.ruom?.slug ?? slugParam)
        setSavedRuomId(data.ruom?.id ?? null)
        setHasUnsavedChanges(false)
        setEditLoading(false)
      })
      .catch(() => {
        setEditError('Error loading')
        setEditLoading(false)
      })
  }, [editMode, slugParam, user?.id, location.state])

  useEffect(() => {
    if (prevSelectedSpaceIdRef.current !== null && selectedSpaceId === null) {
      setOverviewJustOpened(true)
      const t = setTimeout(() => setOverviewJustOpened(false), 400)
      return () => clearTimeout(t)
    }
    prevSelectedSpaceIdRef.current = selectedSpaceId
  }, [selectedSpaceId])

  const selectedSpace = spaces.find((s) => s.id === selectedSpaceId)
  const filesInView = selectedSpace ? selectedSpace.files : rootFiles
  const hasContent = spaces.length > 0 || rootFiles.length > 0

  const addFilesTo = useCallback((files, targetSpaceId = null) => {
    const processed = files.map(createFileWithPreview)
    if (targetSpaceId) {
      setSpaces((prev) =>
        prev.map((s) =>
          s.id === targetSpaceId ? { ...s, files: [...s.files, ...processed] } : s
        )
      )
    } else {
      setRootFiles((prev) => [...prev, ...processed])
    }
    // When adding files and Ruom title is empty, use first file's name (without extension) as title
    if (files.length > 0 && !title.trim()) {
      const firstName = typeof files[0] === 'object' && files[0]?.name
        ? files[0].name
        : String(files[0])
      const baseName = firstName.includes('.') ? firstName.slice(0, firstName.lastIndexOf('.')) : firstName
      if (baseName.trim()) setTitle(baseName.trim())
    }
    setHasUnsavedChanges(true)
  }, [title])

  const removeFile = useCallback((indexOrFile, targetSpaceId = null) => {
    if (targetSpaceId) {
      const index = typeof indexOrFile === 'number' ? indexOrFile : 0
      setSpaces((prev) =>
        prev.map((s) =>
          s.id === targetSpaceId ? { ...s, files: s.files.filter((_, i) => i !== index) } : s
        )
      )
    } else {
      setRootFiles((prev) =>
        typeof indexOrFile === 'number'
          ? prev.filter((_, i) => i !== indexOrFile)
          : prev.filter((f) => f !== indexOrFile)
      )
    }
    setHasUnsavedChanges(true)
  }, [])

  const addLinkTo = useCallback((linkObj, targetSpaceId = null) => {
    const item = createFileWithPreview(linkObj)
    if (targetSpaceId) {
      setSpaces((prev) =>
        prev.map((s) =>
          s.id === targetSpaceId ? { ...s, files: [...s.files, item] } : s
        )
      )
    } else {
      setRootFiles((prev) => [...prev, item])
    }
    setHasUnsavedChanges(true)
  }, [])

  const persistSpacesToRuom = useCallback((nextSpaces) => {
    if (!savedRuomId || !user?.id) return
    setHasUnsavedChanges(true)
  }, [savedRuomId, user?.id])

  const handleUserLogoChange = useCallback((url) => {
    setUserLogo(url)
    if (savedRuomId) setHasUnsavedChanges(true)
  }, [savedRuomId])

  const savePayload = useCallback(() => ({
    title,
    message,
    spaces: spaces.map((s) => ({ ...s, files: s.files || [] })),
    rootFiles,
    userLogo: typeof userLogo === 'string' ? userLogo : null,
    coverGradient: coverGradient || null,
    ruomPassword: passwordRef.current?.trim() || null,
    askForName,
    downloadContentAllowed,
  }), [title, message, spaces, rootFiles, userLogo, coverGradient, askForName, downloadContentAllowed])

  const publishChanges = useCallback(async () => {
    if (!savedRuomId || !user?.id) return false
    setSaving(true)
    try {
      await updateRuom(savedRuomId, user.id, savePayload())
      setHasUnsavedChanges(false)
      showToast('Changes published', 'success')
      return true
    } catch (e) {
      showToast(e?.message || 'Error publishing', 'error')
      return false
    } finally {
      setSaving(false)
    }
  }, [savedRuomId, user?.id, savePayload])

  const saveWithoutPublish = useCallback(async () => {
    if (!user?.id) return false
    setSaving(true)
    try {
      const payload = savePayload()
      if (savedRuomId) {
        await updateRuom(savedRuomId, user.id, payload)
      } else {
        const { ruom, slug } = await createRuom(user.id, payload)
        setSavedRuomId(ruom.id)
        setSavedSlug(slug)
      }
      setHasUnsavedChanges(false)
      showToast('Saved', 'success')
      return true
    } catch (e) {
      showToast(e?.message || 'Error saving', 'error')
      return false
    } finally {
      setSaving(false)
    }
  }, [savedRuomId, user?.id, savePayload])

  const silentSave = useCallback(async () => {
    if (!user?.id) return
    const hasContent = title.trim() || spaces.length > 0 || rootFiles.length > 0
    if (!hasContent) return
    setSaving(true)
    try {
      const payload = savePayload()
      if (savedRuomId) {
        await updateRuom(savedRuomId, user.id, payload)
        setHasUnsavedChanges(false)
      } else {
        const { ruom, slug } = await createRuom(user.id, payload)
        setSavedRuomId(ruom.id)
        setSavedSlug(slug)
        setHasUnsavedChanges(false)
      }
    } catch (_) {
      // keep hasUnsavedChanges true so user can retry via Share
    } finally {
      setSaving(false)
    }
  }, [user?.id, title, spaces, rootFiles, savedRuomId, savePayload])

  const createSpace = ({ name, borderColor }) => {
    const newSpace = { id: crypto.randomUUID(), name, borderColor: borderColor || '#000000', files: [] }
    const nextSpaces = [...spaces, newSpace]
    setSpaces(nextSpaces)
    persistSpacesToRuom(nextSpaces)
  }

  const handleDrop = (e, targetSpaceId = null) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDraggingOver(false)
    const files = e.dataTransfer?.files
    if (files?.length) addFilesTo(Array.from(files), targetSpaceId)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDraggingOver(true)
  }
  const handleDragLeave = (e) => {
    e.preventDefault()
    setIsDraggingOver(false)
  }

  const handleFileSelect = (e, targetSpaceId = null) => {
    const files = e.target.files
    if (files?.length) addFilesTo(Array.from(files), targetSpaceId)
    e.target.value = ''
  }

  useEffect(() => {
    if (!hasUnsavedChanges || !user?.id) return
    const t = setTimeout(() => { silentSave() }, 1500)
    return () => clearTimeout(t)
  }, [hasUnsavedChanges, user?.id, title, message, spaces, rootFiles, userLogo, coverGradient, askForName, downloadContentAllowed, silentSave])

  const openFilePicker = (targetSpaceId = null) => {
    setFilePickerTarget(targetSpaceId)
    fileInputRef.current?.click()
  }

  const handleFileInputChange = (e) => {
    handleFileSelect(e, filePickerTarget)
    setFilePickerTarget(null)
  }

  if (editLoading) {
    return <RuomLoading />
  }
  if (editError) {
    return <RuomError linkTo="/dashboard/ruoms" linkLabel="Back to dashboard" />
  }

  return (
    <div
      className="dashboard-wrapper new-ruom-page"
      data-theme={theme}
      style={styles.wrapper}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={(e) => {
        e.preventDefault()
        handleDrop(e, selectedSpaceId)
      }}
    >
      <div className="page-enter" style={styles.page}>
      <header className="new-ruom-header" style={styles.header}>
        <button
          type="button"
          className="new-ruom-header-btn"
          style={styles.headerBtn}
          onClick={() => {
            if (hasUnsavedChanges) {
              navigateToRef.current = '/dashboard/ruoms'
              setShowUnsavedModal(true)
            } else {
              navigate('/dashboard/ruoms')
            }
          }}
        >
          <ArrowLeft size={22} />
          Back to dashboard
        </button>
        <div className="new-ruom-header-actions" style={styles.headerActions}>
            <button
              type="button"
              className="new-ruom-header-btn"
              style={styles.headerBtn}
              onClick={() => setShowSettingsModal(true)}
            >
              <Settings size={22} />
              Settings
            </button>
            <button
              type="button"
              className="new-ruom-header-btn"
              style={styles.headerBtn}
              onClick={async () => {
                let previewPasswordKey = null
                if (hasPasswordEnabled && passwordRef.current?.trim()) {
                  previewPasswordKey = await storePreviewPasswordHash(passwordRef.current)
                }
                navigate('/dashboard/ruoms/new/preview', {
                  state: {
                    title,
                    message,
                    spaces,
                    rootFiles,
                    userLogo,
                    coverGradient,
                    previewPasswordKey,
                    askForName,
                    downloadContentAllowed,
                    savedSlug,
                    savedRuomId,
                  },
                })
              }}
            >
              <Eye size={22} />
              Preview
            </button>
            <button
              type="button"
              className="new-ruom-share-btn dashboard-btn-primary"
              style={styles.shareBtn}
              disabled={saving}
              onClick={async () => {
                if (!user) {
                  showToast('Please sign in', 'error')
                  return
                }
                if (savedRuomId) {
                  if (hasUnsavedChanges) {
                    const ok = await publishChanges()
                    if (ok) setShowShareModal(true)
                  } else {
                    setShowShareModal(true)
                  }
                  return
                }
                setSaving(true)
                try {
                  const { ruom, slug } = await createRuom(user.id, {
                    title,
                    message,
                    spaces: spaces.map((s) => ({ ...s, files: s.files || [] })),
                    rootFiles,
                    userLogo: typeof userLogo === 'string' ? userLogo : null,
                    coverGradient: coverGradient || null,
                    ruomPassword: passwordRef.current?.trim() || null,
                    askForName,
                    downloadContentAllowed,
                  })
                  setSavedSlug(slug)
                  setSavedRuomId(ruom.id)
                  setHasUnsavedChanges(false)
                  setShowShareModal(true)
                  showToast('Ruom saved', 'success')
                } catch (e) {
                  showToast(e.message || 'Error saving', 'error')
                } finally {
                  setSaving(false)
                }
              }}
            >
              <Share2 size={22} />
              {saving ? 'Saving…' : savedRuomId ? (hasUnsavedChanges ? 'Update' : 'Share') : 'Share your Ruom'}
            </button>
        </div>
      </header>

      {!selectedSpace && (
      <div style={styles.hero}>
        <div style={styles.coverSection}>
          <div
            className="new-ruom-cover-area"
            style={{
              ...styles.coverAreaWrapper,
              ...(!coverGradient && !userLogo ? styles.coverAreaNoGradient : {}),
              ...(userLogo ? styles.coverAreaWithLogo : {}),
            }}
          >
            {coverGradient ? (
              <div
                style={styles.coverPreview}
                onMouseEnter={() => setCoverHover(true)}
                onMouseLeave={() => setCoverHover(false)}
              >
                <div
                  style={{
                    ...styles.coverPreviewBar,
                    background: getGradientCss(coverGradient),
                  }}
                />
                <div style={{ ...styles.coverActionsOverlay, opacity: coverHover ? 1 : 0, pointerEvents: coverHover ? 'auto' : 'none' }}>
                  <div style={styles.coverActions}>
                    <button
                      type="button"
                      className="new-ruom-header-btn new-ruom-cover-overlay-btn"
                      style={styles.coverBtn}
                      onClick={(e) => { e.stopPropagation(); setShowCoverPicker(!showCoverPicker) }}
                    >
                      <Palette size={20} style={styles.coverBtnIcon} />
                      Change cover
                    </button>
                    <button
                      type="button"
                      className="new-ruom-header-btn new-ruom-cover-overlay-btn"
                      style={styles.coverBtn}
                    onClick={(e) => {
                      e.stopPropagation()
                      setCoverGradient(null)
                      setShowCoverPicker(false)
                      if (savedRuomId) setHasUnsavedChanges(true)
                    }}
                    >
                      <X size={20} style={styles.coverBtnIcon} />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="new-ruom-header-btn new-ruom-add-cover-btn"
                style={styles.addCoverBtn}
                onClick={() => setShowCoverPicker(!showCoverPicker)}
              >
                <ImagePlus size={20} style={{ flexShrink: 0 }} />
                Add cover to your Ruom
              </button>
            )}
            {userLogo && (
              <div
                className="new-ruom-logo-overlay"
                style={styles.logoOverlay}
                onMouseEnter={() => setLogoHover(true)}
                onMouseLeave={() => setLogoHover(false)}
              >
                <img src={userLogo} alt="Your logo" className="new-ruom-user-logo" style={styles.userLogo} />
                <button
                  type="button"
                  className="new-ruom-logo-remove-btn"
                  style={{
                    ...styles.logoRemoveBtn,
                    opacity: logoHover ? 1 : 0,
                    pointerEvents: logoHover ? 'auto' : 'none',
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    setUserLogo(null)
                    if (savedRuomId) setHasUnsavedChanges(true)
                  }}
                  aria-label="Remove logo"
                >
                  <X size={20} />
                </button>
              </div>
            )}
          </div>
          <div className={`cover-picker-wrap${showCoverPicker ? ' cover-picker-wrap--open' : ''}`}>
            <div className="cover-picker-inner" style={styles.coverPicker}>
              <div style={styles.coverPickerGrid}>
                {RUOM_COVER_GRADIENTS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className={`cover-swatch-btn${coverGradient === g.id ? ' is-active' : ''}`}
                    style={{
                      ...styles.coverSwatch,
                      ...(coverGradient === g.id ? styles.coverSwatchActive : {}),
                    }}
                    onClick={() => {
                      setCoverGradient(g.id)
                      setShowCoverPicker(false)
                      if (savedRuomId) setHasUnsavedChanges(true)
                    }}
                    title={g.name}
                  >
                    <span style={{ ...styles.coverSwatchGradient, background: getGradientCss(g.id) }} aria-hidden />
                    <span className="cover-swatch-label" style={styles.coverSwatchLabel}>{g.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <InlineEditable
          value={title}
          onChange={(v) => { setTitle(v); if (savedRuomId) setHasUnsavedChanges(true) }}
          placeholder="Give your ruom a title"
          className="new-ruom-hero-title"
          style={{ ...styles.title, borderBottomWidth: 0, borderBottomColor: 'transparent' }}
        />
        <InlineEditable
          value={message}
          onChange={(v) => { setMessage(v); if (savedRuomId) setHasUnsavedChanges(true) }}
          placeholder="Add a personal message"
          multiline
          className="new-ruom-hero-message"
          style={{ ...styles.message, borderBottomWidth: 0, borderBottomColor: 'transparent' }}
        />

        {hasContent ? (
          <div className="new-ruom-action-buttons" style={styles.actionButtons}>
            <button
              type="button"
              className="new-ruom-header-btn"
              style={styles.headerBtn}
              onClick={() => { setEditingSpaceId(null); setShowSpaceModal(true) }}
            >
              <FolderPlus size={22} />
              Create space
            </button>
            <button
              type="button"
              className="new-ruom-header-btn"
              style={styles.headerBtn}
              onClick={() => openFilePicker(null)}
            >
              <Upload size={22} />
              Add files
            </button>
            <button
              type="button"
              className="new-ruom-header-btn"
              style={styles.headerBtn}
              onClick={() => { setAddLinkTarget(null); setShowAddLinkModal(true) }}
            >
              <LinkIcon size={22} />
              Add link
            </button>
          </div>
        ) : (
          <div style={styles.fillSection}>
            <div className="new-ruom-fill-row" style={styles.fillRow}>
              <button
                type="button"
                className="new-ruom-create-space-btn"
                style={styles.createSpaceBtn}
                onClick={() => { setEditingSpaceId(null); setShowSpaceModal(true) }}
              >
                <FolderPlus size={24} style={{ marginBottom: 8 }} />
                <span style={styles.createSpaceText}>Create space</span>
              </button>
              <div
                style={{
                  ...styles.dropColumn,
                  ...(isDraggingOver ? styles.dropZoneActive : {}),
                }}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={(e) => { handleDrop(e, null); e.stopPropagation() }}
              >
                <div
                  className="new-ruom-empty-drop"
                  style={styles.emptyDrop}
                  onClick={() => openFilePicker(null)}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => { handleDrop(e, null); e.stopPropagation() }}
                >
                  <Upload size={32} style={{ color: 'var(--dash-text-muted)', marginBottom: 8 }} />
                  <span style={styles.emptyText}>Drop files here or click</span>
                  <span style={{ marginTop: 12, fontSize: '0.85rem', color: 'var(--dash-text-muted)' }}>— or —</span>
                  <button
                    type="button"
                    className="new-ruom-header-btn"
                    style={{ ...styles.addLinkBtn, marginTop: 8 }}
                    onClick={(e) => { e.stopPropagation(); setAddLinkTarget(null); setShowAddLinkModal(true) }}
                  >
                    <LinkIcon size={18} />
                    Add a link
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      )}

      <AddLinkModal
        isOpen={showAddLinkModal}
        onClose={() => { setShowAddLinkModal(false); setAddLinkTarget(null) }}
        onAdd={(linkObj) => { addLinkTo(linkObj, addLinkTarget); setShowAddLinkModal(false); setAddLinkTarget(null) }}
      />
      <CreateSpaceModal
        isOpen={showSpaceModal}
        onClose={() => { setShowSpaceModal(false); setEditingSpaceId(null) }}
        onCreate={createSpace}
        editSpaceId={editingSpaceId}
        editInitial={editingSpaceId ? spaces.find((s) => s.id === editingSpaceId) : null}
        onEdit={(id, { name, borderColor }) => {
          const nextSpaces = spaces.map((s) => (s.id === id ? { ...s, name, borderColor } : s))
          setSpaces(nextSpaces)
          setShowSpaceModal(false)
          setEditingSpaceId(null)
          persistSpacesToRuom(nextSpaces)
        }}
      />
      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        userLogo={userLogo}
        onUserLogoChange={handleUserLogoChange}
        hasPassword={hasPasswordEnabled}
        onRuomPasswordChange={async (v) => {
          const val = (v ?? '').trim()
          passwordRef.current = val
          setHasPasswordEnabled(!!val)
          if (savedRuomId && user?.id) {
            try {
              await setRuomPassword(savedRuomId, val || null)
              if (val) showToast('Password saved', 'success')
              else showToast('Password removed', 'success')
            } catch (e) {
              showToast(e?.message || 'Failed to save password', 'error')
            }
          }
        }}
        askForName={askForName}
        onAskForNameChange={(v) => { setAskForName(v); if (savedRuomId) setHasUnsavedChanges(true) }}
        downloadContentAllowed={downloadContentAllowed}
        onDownloadContentAllowedChange={(v) => { setDownloadContentAllowed(v); if (savedRuomId) setHasUnsavedChanges(true) }}
        ruomId={savedRuomId}
        userId={user?.id}
        onInviteSuccess={() => showToast('Invite sent', 'success')}
        onInviteError={(msg) => showToast(msg, 'error')}
      />
      <ShareRuomModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        slug={savedSlug}
        ruomId={savedRuomId}
        userId={user?.id}
        contacts={contacts}
        onCopyLink={() => showToast('Link copied to clipboard', 'success')}
        onShareToContacts={({ sent, total, error }) => {
          if (error) showToast(error, 'error')
          else if (sent > 0) showToast(sent === total ? `Shared with ${sent} contact${sent > 1 ? 's' : ''}` : `Shared with ${sent} of ${total} contacts`, 'success')
        }}
        onPreviewAsVisitor={async () => {
          setShowShareModal(false)
          if (hasPasswordEnabled && passwordRef.current?.trim()) {
            previewPasswordKeyRef.current = await storePreviewPasswordHash(passwordRef.current)
            setShowVisitorPassword(true)
          } else if (askForName) {
            setShowVisitorName(true)
          } else {
            showToast('No password or name required. Open the link to view.', 'success')
          }
        }}
      />
      <VisitorPasswordModal
        isOpen={showVisitorPassword}
        onClose={() => setShowVisitorPassword(false)}
        onVerify={(input) => verifyPreviewPassword(previewPasswordKeyRef.current, input)}
        onSuccess={() => {
          if (askForName) setShowVisitorName(true)
          else showToast('Welcome!', 'success')
        }}
      />
      <VisitorNameModal
        isOpen={showVisitorName}
        onClose={() => setShowVisitorName(false)}
        onSubmit={(name) => showToast(`Welcome, ${name}!`, 'success')}
      />

      {showUnsavedModal && createPortal(
        <div
          className={`unsaved-changes-modal-overlay dashboard-wrapper ${isUnsavedModalClosing ? 'modal-overlay-out' : ''}`}
          data-theme={theme}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.2)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 24,
          }}
          onClick={() => {
            if (isUnsavedModalClosing) return
            setIsUnsavedModalClosing(true)
            setTimeout(() => { setShowUnsavedModal(false); setIsUnsavedModalClosing(false) }, 200)
          }}
        >
          <div
            className={`unsaved-changes-modal ${isUnsavedModalClosing ? 'modal-out' : ''}`}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: 440,
              padding: '2rem 2rem 2.25rem',
              backgroundColor: 'var(--dash-card)',
              borderRadius: 20,
              boxShadow: '0 24px 48px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(0, 0, 0, 0.04)',
              isolation: 'isolate',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="unsaved-changes-modal-close"
              onClick={() => {
                if (isUnsavedModalClosing) return
                setIsUnsavedModalClosing(true)
                setTimeout(() => { setShowUnsavedModal(false); setIsUnsavedModalClosing(false) }, 200)
              }}
              aria-label="Close"
            >
              <X size={20} />
            </button>
            <div className="unsaved-changes-modal-icon-wrap">
              <AlertCircle size={28} className="unsaved-changes-modal-icon" aria-hidden />
            </div>
            <h3 className="unsaved-changes-modal-title">Unsaved changes</h3>
            <p className="unsaved-changes-modal-text">
              Do you want to publish them before leaving, or save without publishing?
            </p>
            <div className="unsaved-changes-modal-actions">
              <button
                type="button"
                className="unsaved-changes-btn unsaved-changes-btn--secondary"
                onClick={() => {
                  if (isUnsavedModalClosing) return
                  setIsUnsavedModalClosing(true)
                  setTimeout(() => {
                    setShowUnsavedModal(false)
                    setIsUnsavedModalClosing(false)
                    setHasUnsavedChanges(false)
                    navigate(navigateToRef.current || '/dashboard/ruoms')
                  }, 200)
                }}
              >
                Discard
              </button>
              <button
                type="button"
                className="unsaved-changes-btn unsaved-changes-btn--secondary"
                disabled={saving}
                onClick={async () => {
                  if (isUnsavedModalClosing) return
                  const ok = await saveWithoutPublish()
                  if (!ok) return
                  setIsUnsavedModalClosing(true)
                  const target = navigateToRef.current || '/dashboard/ruoms'
                  setTimeout(() => {
                    setShowUnsavedModal(false)
                    setIsUnsavedModalClosing(false)
                    navigate(target)
                  }, 200)
                }}
              >
                {saving ? 'Saving…' : 'Save but not publish'}
              </button>
              <button
                type="button"
                className="unsaved-changes-btn unsaved-changes-btn--primary"
                disabled={saving}
                onClick={async () => {
                  if (isUnsavedModalClosing) return
                  const ok = await publishChanges()
                  if (!ok) return
                  setIsUnsavedModalClosing(true)
                  const target = navigateToRef.current || '/dashboard/ruoms'
                  setTimeout(() => {
                    setShowUnsavedModal(false)
                    setIsUnsavedModalClosing(false)
                    navigate(target)
                  }, 200)
                }}
              >
                {saving ? 'Publishing…' : 'Publish'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
        style={{ display: 'none' }}
        onChange={handleFileInputChange}
      />

      {selectedSpace ? (
        <div
          className="space-view-enter"
          style={{
            ...styles.spaceView,
            borderColor: selectedSpace.borderColor || '#000000',
          }}
        >
          <button
            type="button"
            style={styles.spaceBack}
            onClick={() => setSelectedSpaceId(null)}
          >
            <ArrowLeft size={18} />
            {selectedSpace.name}
          </button>
          <div
            style={{
              ...styles.spaceContent,
              ...(isDraggingOver ? styles.dropZoneActive : {}),
            }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={(e) => { handleDrop(e, selectedSpace.id); e.stopPropagation() }}
          >
            {filesInView.length > 0 ? (
              <div className="space-files-enter" style={styles.filesGrid}>
                {filesInView.map((file, i) => (
                  <FileItem
                    key={file.id || file.name || file.file_name || `file-${i}`}
                    file={{
                      ...file,
                      name: file.name || file.file_name,
                      url: file.url || file.preview || (file.storage_path && getRuomFileUrl(file.storage_path)),
                    }}
                    onRemove={() => removeFile(i, selectedSpace.id)}
                    inSpace
                  />
                ))}
                <button
                  type="button"
                  className="space-add-file-btn"
                  style={styles.addFileBtn}
                  onClick={() => openFilePicker(selectedSpace.id)}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => { handleDrop(e, selectedSpace.id); e.stopPropagation() }}
                >
                  <Upload size={32} style={{ color: 'var(--dash-text-muted)' }} />
                  <span style={styles.addFileLabel}>Add files</span>
                </button>
                <button
                  type="button"
                  className="space-add-file-btn"
                  style={styles.addFileBtn}
                  onClick={() => { setAddLinkTarget(selectedSpace.id); setShowAddLinkModal(true) }}
                >
                  <LinkIcon size={32} style={{ color: 'var(--dash-text-muted)' }} />
                  <span style={styles.addFileLabel}>Add link</span>
                </button>
              </div>
            ) : (
              <div
                className="new-ruom-empty-drop"
                style={styles.spaceEmptyDrop}
                onClick={() => openFilePicker(selectedSpace.id)}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={(e) => { handleDrop(e, selectedSpace.id); e.stopPropagation() }}
              >
                <Upload size={40} style={{ color: 'var(--dash-text-muted)', marginBottom: 12 }} />
                <span style={styles.emptyText}>Drop files here or click</span>
                <span style={{ marginTop: 12, fontSize: '0.85rem', color: 'var(--dash-text-muted)' }}>— or —</span>
                <button
                  type="button"
                  className="new-ruom-header-btn"
                  style={{ ...styles.addLinkBtn, marginTop: 8 }}
                  onClick={(e) => { e.stopPropagation(); setAddLinkTarget(selectedSpace.id); setShowAddLinkModal(true) }}
                >
                  <LinkIcon size={18} />
                  Add a link
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
      <div
        className={`ruom-overview-enter ruom-overview-drop-zone ${overviewJustOpened ? 'ruom-overview-hide-border' : ''}`}
        style={{
          ...styles.dropZone,
          border: 'none',
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={(e) => { handleDrop(e, null); e.stopPropagation() }}
      >
        <div className="dashboard-card-row new-ruom-cards" style={styles.cardRow}>
          {spaces.map((space) => (
            <div key={space.id} className="new-ruom-space-card-wrap">
              <SpaceCard
                title={space.name}
                fileCount={space.files.length}
                borderColor={space.borderColor || '#000000'}
                isSelected={selectedSpaceId === space.id}
                onClick={() => setSelectedSpaceId(space.id)}
                onDrop={(files) => addFilesTo(files, space.id)}
                onDelete={() => {
                  const nextSpaces = spaces.filter((s) => s.id !== space.id)
                  setSpaces(nextSpaces)
                  setSelectedSpaceId((prev) => (prev === space.id ? null : prev))
                  persistSpacesToRuom(nextSpaces)
                }}
                onRename={() => {
                  setEditingSpaceId(space.id)
                  setShowSpaceModal(true)
                }}
                onChangeColor={() => {
                  setEditingSpaceId(space.id)
                  setShowSpaceModal(true)
                }}
              />
            </div>
          ))}
          {rootFiles.map((file, i) => (
            <FileItem
              key={file.id || file.name || file.file_name || `root-${i}`}
              file={{
                ...file,
                name: file.name || file.file_name,
                url: file.url || file.preview || (file.storage_path && getRuomFileUrl(file.storage_path)),
              }}
              onRemove={() => removeFile(file, null)}
              inSpace
              fillCell={spaces.length > 0 || rootFiles.length > 1}
              singleItem={spaces.length === 0 && rootFiles.length === 1}
            />
          ))}
        </div>
      </div>
      )}
      </div>
    </div>
  )
}

export default function NewRuom({ editMode = false }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <NewRuomContent editMode={editMode} />
      </ToastProvider>
    </ThemeProvider>
  )
}

const styles = {
  wrapper: {
    minHeight: '100vh',
    backgroundColor: 'var(--dash-bg)',
    padding: 24,
  },
  page: {
    maxWidth: 1100,
    margin: '0 auto',
    paddingLeft: 16,
    paddingRight: 16,
    paddingBottom: 48,
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.5rem',
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  headerBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.6rem',
    minHeight: 44,
    padding: '0 1.25rem',
    fontSize: '0.9375rem',
    fontWeight: 500,
    color: 'var(--dash-text)',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 8,
    cursor: 'pointer',
  },
  shareBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.6rem',
    minHeight: 44,
    padding: '0 1.25rem',
    fontSize: '0.9375rem',
    fontWeight: 500,
    color: '#fff',
    backgroundColor: '#3a86ff',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
  },
  coverAreaWrapper: {
    position: 'relative',
    width: '100%',
    minHeight: 200,
  },
  coverAreaNoGradient: {
    minHeight: 'auto',
  },
  coverAreaWithLogo: {
    minHeight: 280,
  },
  logoOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'transform 0.25s cubic-bezier(0.34, 1.2, 0.64, 1)',
  },
  userLogo: {
    width: 200,
    height: 250,
    borderRadius: 16,
    objectFit: 'contain',
    boxShadow: '0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.08)',
    transition: 'transform 0.25s cubic-bezier(0.34, 1.2, 0.64, 1), box-shadow 0.25s ease',
  },
  logoRemoveBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 36,
    height: 36,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    backdropFilter: 'blur(8px)',
    color: '#fff',
    border: 'none',
    cursor: 'pointer',
    transition: 'opacity 0.2s ease, transform 0.2s cubic-bezier(0.34, 1.2, 0.64, 1)',
  },
  hero: {
    marginBottom: '2rem',
  },
  title: {
    fontSize: '2.25rem',
    fontWeight: 700,
    color: 'var(--dash-text)',
    marginBottom: '0.75rem',
  },
  message: {
    fontSize: '1.2rem',
    color: 'var(--dash-text-muted)',
    lineHeight: 1.5,
    marginBottom: '1.25rem',
  },
  creatorRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginTop: '0.25rem',
  },
  coverSection: {
    marginBottom: '1.25rem',
  },
  addCoverBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.6rem',
    padding: '0.6rem 1.25rem',
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--dash-text-muted)',
    backgroundColor: 'transparent',
    border: '1px dashed var(--dash-border)',
    borderRadius: 10,
    cursor: 'pointer',
    transition: 'border-color 0.2s, color 0.2s',
  },
  coverPreview: {
    position: 'relative',
    width: '100%',
  },
  coverPreviewBar: {
    height: 200,
    borderRadius: 16,
    width: '100%',
  },
  coverActionsOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    transition: 'opacity 0.2s ease',
  },
  coverActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.6rem 0.9rem',
    borderRadius: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    backdropFilter: 'blur(10px)',
  },
  coverBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.6rem 1.1rem',
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'rgba(255, 255, 255, 0.95)',
    borderColor: 'rgba(255, 255, 255, 0.25)',
    backgroundColor: 'transparent',
    borderRadius: 10,
  },
  coverBtnIcon: {
    flexShrink: 0,
    opacity: 0.9,
  },
  coverPicker: {
    padding: '1rem',
    backgroundColor: 'var(--dash-bg)',
    borderRadius: 14,
    border: '1px solid var(--dash-border)',
  },
  coverPickerGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))',
    gap: '0.75rem',
  },
  coverSwatch: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    padding: 0,
    width: '100%',
    minWidth: 72,
    height: 'auto',
    borderRadius: 12,
    border: '2px solid transparent',
    cursor: 'pointer',
    overflow: 'hidden',
    backgroundColor: 'var(--dash-bg)',
  },
  coverSwatchGradient: {
    flex: '1 1 auto',
    minHeight: 44,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  coverSwatchActive: {
    borderColor: 'var(--dash-text)',
  },
  coverSwatchLabel: {
    display: 'block',
    padding: '0.35rem 0.4rem 0',
    fontSize: '0.7rem',
    fontWeight: 500,
    color: 'var(--dash-text-muted)',
    textAlign: 'center',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    backgroundColor: 'var(--dash-bg)',
  },
  creatorAvatarWrap: {
    position: 'relative',
    cursor: 'pointer',
    borderRadius: '50%',
    overflow: 'hidden',
  },
  creatorAvatar: {
    width: 28,
    height: 28,
    borderRadius: '50%',
    objectFit: 'cover',
    display: 'block',
  },
  creatorAvatarPlaceholder: {
    width: 28,
    height: 28,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'var(--dash-accent)',
    color: '#fff',
    fontSize: '0.85rem',
    fontWeight: 600,
  },
  creatorName: {
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--dash-text)',
  },
  creatorAvatarHint: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.65rem',
    fontWeight: 500,
    color: '#fff',
    backgroundColor: 'rgba(0,0,0,0.5)',
    opacity: 0,
    transition: 'opacity 0.2s',
    borderRadius: '50%',
    padding: 4,
    textAlign: 'center',
  },
  creator: {
    fontSize: '0.85rem',
    color: 'var(--dash-text-muted)',
    opacity: 0.9,
  },
  actionButtons: {
    display: 'flex',
    gap: '0.5rem',
    marginTop: '1.5rem',
    flexWrap: 'wrap',
  },
  fillSection: {
    marginTop: '1.5rem',
    marginBottom: '1.5rem',
  },
  fillRow: {
    display: 'flex',
    gap: '1rem',
    maxWidth: 800,
    margin: '0 auto',
  },
  createSpaceBtn: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 260,
    padding: '1.5rem',
    backgroundColor: 'var(--dash-card)',
    border: '2px dashed var(--dash-border)',
    borderRadius: 12,
    color: 'var(--dash-text-muted)',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  createSpaceText: {
    fontSize: '0.9rem',
    color: 'var(--dash-text-muted)',
  },
  dropColumn: {
    flex: 1,
    minWidth: 0,
    minHeight: 260,
    display: 'flex',
    borderRadius: 12,
    padding: '1.5rem',
    backgroundColor: 'var(--dash-card)',
    border: '2px dashed var(--dash-border)',
    transition: 'background-color 0.2s, border-color 0.2s',
  },
  spaceView: {
    marginTop: '1rem',
    padding: '1.5rem',
    border: '1px solid',
    borderRadius: 20,
    backgroundColor: 'var(--dash-card)',
  },
  spaceBack: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 0',
    marginBottom: '1rem',
    backgroundColor: 'transparent',
    border: 'none',
    color: 'var(--dash-text)',
    fontSize: '0.95rem',
    cursor: 'pointer',
  },
  spaceContent: {
    minHeight: 200,
    borderRadius: 12,
    padding: '1.5rem',
    transition: 'background-color 0.2s',
  },
  spaceEmptyDrop: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
    border: '2px dashed var(--dash-border)',
    borderRadius: 12,
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  dropZone: {
    borderRadius: 16,
    padding: '1rem',
    border: '2px dashed transparent',
    transition: 'border-color 0.2s',
  },
  dropZoneActive: {
    borderColor: '#000',
  },
  cardRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gridAutoRows: 220,
    gap: '1rem',
    marginBottom: '1.5rem',
    alignItems: 'stretch',
  },
  filesSection: {
    marginTop: '0.5rem',
  },
  filesTitle: {
    fontSize: '1rem',
    fontWeight: 600,
    color: 'var(--dash-text)',
    margin: '0 0 1rem 0',
  },
  filesGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '1rem',
    alignItems: 'stretch',
    minHeight: 220,
  },
  addFileBtn: {
    flex: '0 0 auto',
    width: 140,
    minWidth: 120,
    maxWidth: 160,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.35rem',
    padding: 0,
    border: '1px dashed var(--dash-border)',
    borderRadius: 10,
    backgroundColor: 'transparent',
    cursor: 'pointer',
    transition: 'border-color 0.2s, background-color 0.2s',
    minHeight: 120,
    aspectRatio: '1',
  },
  addFileLabel: {
    fontSize: '0.85rem',
    color: 'var(--dash-text-muted)',
  },
  addLinkBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.5rem',
    padding: '0.5rem 1rem',
    fontSize: '0.9rem',
    fontWeight: 500,
    color: 'var(--dash-text)',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 8,
    cursor: 'pointer',
  },
  rootFilesGrid: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.75rem',
  },
  rootFileCard: {
    flex: '0 0 auto',
    width: 140,
    padding: '0.75rem',
    backgroundColor: 'var(--dash-card)',
    border: '1px solid var(--dash-border)',
    borderRadius: 12,
    boxShadow: '0 1px 4px rgba(0, 0, 0, 0.06)',
  },
  emptyDrop: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 0,
    cursor: 'pointer',
    transition: 'all 0.2s',
  },
  emptyText: {
    fontSize: '0.9rem',
    color: 'var(--dash-text-muted)',
  },
}
